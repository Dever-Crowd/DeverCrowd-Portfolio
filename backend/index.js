
require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./config/database");
const redis = require("./config/redis");

const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const { securityHeaders } = require("./middlewares/security");
const logger = require("./utils/logger");

const adminRoutes = require("./routes/admin.route");
const authRoutes = require("./routes/auth.route");
const projectRoutes = require("./routes/project.route");
const contactRoutes = require("./routes/message.route");
const blogRoutes = require("./routes/blog.route");
const pricingRoutes = require("./routes/pricing.route");
const statsRoutes = require("./routes/stats.route");
const httpResponse = require("./utils/httpResponse");

const app = express();

console.log("MONGO_URI:", process.env.MONGODB_URI ? "LOADED ✓" : "MISSING ✗");
console.log("REDIS_URL:", process.env.REDIS_URL ? "LOADED ✓" : "MISSING ✗");

// ─── Middleware ─────────────────────────────────────────

app.disable("x-powered-by");
app.use(securityHeaders);

app.use(
  cors({
    origin: process.env.ALLOWED_ORIGIN || "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(bodyParser.urlencoded({ extended: true, limit: "100kb" }));
app.use(bodyParser.json({ limit: "100kb" }));
app.set("trust proxy", 1);

// ─── Health Check ───────────────────────────────────────

app.get("/health", (req, res) => {
  const mongoReady = mongoose.connection.readyState === 1;
  const redisReady = redis.isReady;

  const healthy = mongoReady && redisReady;

  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "error",
    services: {
      mongodb: mongoReady ? "connected" : "disconnected",
      redis: redisReady ? "connected" : "disconnected",
    },
  });
});

// ─── Routes ─────────────────────────────────────────────

app.use("/api/admin", adminRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/blogs", blogRoutes);
app.use("/api/pricing", pricingRoutes);
app.use("/api/stats", statsRoutes);
app.use("/uploads", express.static("uploads"));

// ─── 404 ─────────────────────────────────────────────────

app.use((req, res) => {
  res.status(404).json({
    status: "fail",
    data: "Page Not Found",
  });
});

// ─── Global Error Handler ────────────────────────────────

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      status: httpResponse.status.badrequest,
      message: httpResponse.message.invalidjsonformat,
      data: null,
    });
  }

  const code = err.statusCode || 500;

  res.status(code).json({
    status: code,
    message:
      process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message,
    data: null,
  });
});

// ─── Server Startup ──────────────────────────────────────

const PORT = process.env.PORT || 3001;

let server;

const startServer = async () => {
  try {
    // Connect MongoDB
    await connectDB();

    // Connect Redis if not already connected
    if (!redis.isOpen) {
      await redis.connect();
    }

    console.log("All database connections established ✓");

    server = app.listen(PORT, () => {
      console.log(
        `Server running on port ${PORT} [${process.env.NODE_ENV || "development"}]`
      );
    });

  } catch (error) {
    console.error("Server startup failed:", error);

    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect().catch(() => {});
    }

    if (redis.isOpen) {
      await redis.quit().catch(() => {});
    }

    process.exit(1);
  }
};

// ─── Graceful Shutdown ───────────────────────────────────

const shutdown = async (signal) => {
  console.log(`${signal} received. Shutting down...`);

  if (server) {
    server.close(async () => {
      try {
        await mongoose.disconnect();

        if (redis.isOpen) {
          await redis.quit();
        }

        console.log("All connections closed ✓");
        process.exit(0);
      } catch (error) {
        console.error("Shutdown error:", error);
        process.exit(1);
      }
    });
  } else {
    process.exit(0);
  }
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

startServer();
