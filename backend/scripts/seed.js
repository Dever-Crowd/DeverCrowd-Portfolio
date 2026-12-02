
require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env"),
});

const mongoose = require("mongoose");
const connectDB = require("../config/database");
const redis = require("../config/redis");

const JWThandler = require("../utils/JWThandler");
const Admin = require("../models/admin.schema");
const bcrypt = require("bcryptjs");

const seed = async () => {
  try {
    await connectDB();

    const email = "swilam.per@gmail.com";
    const username = "admin";
    const nickname = "swilam";
    const password = "Admin123!";
    const role = "CEO";
    const pic = null;

    const passwordHashing = await bcrypt.hash(password, 10);

    const newAdmin = new Admin({
      username,
      nickname,
      password: passwordHashing,
      role,
      email,
      pic,
    });

    newAdmin.token = await JWThandler.generateJWT({
      username,
      role,
      pic,
    });

    await newAdmin.save();

    console.log("Admin seeded successfully ✓");

  } catch (error) {
    console.error("Seed failed:", error);

    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
    console.log("MongoDB disconnected ✓");

    // Close Redis if its client is connected
    if (redis.isOpen) {
      await redis.quit();
      console.log("Redis disconnected ✓");
    }
  }
};

seed();
