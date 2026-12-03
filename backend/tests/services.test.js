const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Module = require("module");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");

describe("Cloudinary media helper", () => {
  it("extracts public_id from Cloudinary URLs and ignores non-Cloudinary URLs", () => {
    const origLoad = Module._load;
    Module._load = function (req) {
      if (req.endsWith("config/cloudinary")) return { uploader: { destroy: async () => {} } };
      return origLoad.apply(this, arguments);
    };

    delete require.cache[require.resolve("../utils/cloudinaryMedia")];
    const { extractCloudinaryPublicId } = require("../utils/cloudinaryMedia");

    assert.equal(
      extractCloudinaryPublicId(
        "https://res.cloudinary.com/dlx9aqseo/image/upload/v1752824800/projects/sample_img.webp"
      ),
      "projects/sample_img"
    );
    assert.equal(extractCloudinaryPublicId("/projects/local.webp"), null);
    assert.equal(extractCloudinaryPublicId(null), null);

    Module._load = origLoad;
  });
});

describe("Pricing service", () => {
  it("caches public plans, validates bounds, and recalculates realPrice on update", async () => {
    const store = new Map();
    const mockRedis = {
      isReady: true,
      async get(k) { return store.get(k) ?? null; },
      async set(k, v) { store.set(k, v); },
      async del(keys) { for (const k of [].concat(keys)) store.delete(k); },
    };

    let storedPlan = {
      _id: "p1",
      title: "Pro",
      slug: "pro",
      originalPrice: 200,
      discountPercent: 20,
      realPrice: 160,
      isActive: true,
    };

    class MockPricing {
      constructor(d) { Object.assign(this, d); }
      async save() { return this; }
      static find() {
        return {
          sort() {
            return {
              async lean() { return [storedPlan]; }
            };
          }
        };
      }
      static async findOne() { return null; }
      static async findById(id) { return id === "p1" ? storedPlan : null; }
      static async findByIdAndUpdate(id, fields) {
        storedPlan = { ...storedPlan, ...fields };
        return storedPlan;
      }
      static async findByIdAndDelete(id) { return id === "p1" ? storedPlan : null; }
    }
    class MockLog { async save() {} }

    const origLoad = Module._load;
    Module._load = function (req) {
      if (req.endsWith("config/redis")) return mockRedis;
      if (req.endsWith("pricing.schema")) return MockPricing;
      if (req.endsWith("log.schema")) return MockLog;
      return origLoad.apply(this, arguments);
    };

    delete require.cache[require.resolve("../utils/cache")];
    delete require.cache[require.resolve("../services/pricing.service")];
    const pricingService = require("../services/pricing.service");

    const publicList = await pricingService.listPublicPlans();
    assert.equal(publicList.length, 1);
    assert.equal(store.has(pricingService.PUBLIC_PRICING_CACHE_KEY), true);

    await assert.rejects(
      () => pricingService.createPlan({ title: "Bad", slug: "bad", originalPrice: -5 }, { id: "u1", username: "a" }),
      (err) => err.statusCode === 400
    );

    const updated = await pricingService.updatePlan("p1", { discountPercent: 50 }, { id: "u1", username: "a" });
    assert.equal(updated.realPrice, 100);
    assert.equal(store.has(pricingService.PUBLIC_PRICING_CACHE_KEY), false);

    Module._load = origLoad;
  });
});

describe("Project service", () => {
  it("hides cost for unauthenticated users, cleans up removed Cloudinary images, and invalidates cache", async () => {
    const store = new Map();
    const destroyedIds = [];
    const mockRedis = {
      isReady: true,
      async get(k) { return store.get(k) ?? null; },
      async set(k, v) { store.set(k, v); },
      async del(keys) { for (const k of [].concat(keys)) store.delete(k); },
      async *scanIterator({ MATCH }) {
        const prefix = MATCH.replace(/\*$/, "");
        for (const k of store.keys()) {
          if (k.startsWith(prefix)) yield k;
        }
      },
    };
    const mockCloudinary = {
      uploader: {
        async destroy(publicId) { destroyedIds.push(publicId); },
      },
    };

    let projectDoc = {
      _id: "proj1",
      title: "App",
      status: "completed",
      cost: 5000,
      pic: "https://res.cloudinary.com/demo/image/upload/v1/projects/old1.png",
      images: [
        "https://res.cloudinary.com/demo/image/upload/v1/projects/old1.png",
        "https://res.cloudinary.com/demo/image/upload/v1/projects/old2.png",
      ],
      async save() { return this; },
    };

    class MockProject {
      constructor(d) { Object.assign(this, d); }
      async save() { return this; }
      static findById() {
        const doc = projectDoc;
        const thenable = Promise.resolve(doc);
        return {
          lean() {
            return {
              select() {
                const { cost, ...rest } = doc;
                return Promise.resolve(rest);
              },
              then: thenable.then.bind(thenable),
            };
          },
          then: thenable.then.bind(thenable),
          catch: thenable.catch.bind(thenable),
        };
      }
      static async findByIdAndDelete() { return projectDoc; }
    }

    const origLoad = Module._load;
    Module._load = function (req) {
      if (req.endsWith("config/redis")) return mockRedis;
      if (req.endsWith("config/cloudinary")) return mockCloudinary;
      if (req.endsWith("project.schema")) return MockProject;
      return origLoad.apply(this, arguments);
    };

    delete require.cache[require.resolve("../utils/cache")];
    delete require.cache[require.resolve("../utils/cloudinaryMedia")];
    delete require.cache[require.resolve("../services/project.service")];
    const projectService = require("../services/project.service");

    const publicProj = await projectService.getProjectById("proj1", { isAuthenticated: false });
    assert.equal(publicProj.cost, undefined);

    await projectService.updateProject(
      "proj1",
      {
        imageManifest: JSON.stringify([
          { type: "existing", url: "https://res.cloudinary.com/demo/image/upload/v1/projects/old2.png" },
        ]),
      },
      {},
      null
    );

    // Wait a tick for fire-and-forget cleanup promise
    await new Promise((r) => setTimeout(r, 10));
    assert.deepEqual(destroyedIds, ["projects/old1"]);

    Module._load = origLoad;
  });
});

describe("Auth service", () => {
  it("locks account after 5 failed attempts and revokes session cache on password reset", async () => {
    process.env.JWT_SECRET_KEY = "test-secret";
    const store = new Map();
    const mockRedis = {
      isReady: true,
      async get(k) { return store.get(k) ?? null; },
      async set(k, v) { store.set(k, String(v)); },
      async incr(k) { const n = (Number(store.get(k)) || 0) + 1; store.set(k, String(n)); return n; },
      async expire() {},
      async del(keys) { for (const k of [].concat(keys)) store.delete(k); },
    };

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const userDoc = {
      _id: "u1",
      username: "omar",
      role: "CEO",
      pic: null,
      password: bcrypt.hashSync("OldPass@123", 10),
      token: "old-reg",
      tokenVersion: 0,
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: new Date(Date.now() + 60_000),
      async save() { return this; },
    };

    const MockAdmin = {
      async findOne(q) {
        if (q.username === "omar") return userDoc;
        if (q.resetPasswordTokenHash === userDoc.resetPasswordTokenHash) return userDoc;
        return null;
      },
    };

    const origLoad = Module._load;
    Module._load = function (req) {
      if (req.endsWith("config/redis")) return mockRedis;
      if (req.endsWith("admin.schema")) return MockAdmin;
      if (req.endsWith("config/mailer")) return { sendPasswordResetEmail: async () => {} };
      return origLoad.apply(this, arguments);
    };

    delete require.cache[require.resolve("../middlewares/auth")];
    delete require.cache[require.resolve("../services/auth.service")];
    const authService = require("../services/auth.service");

    for (let i = 0; i < 5; i++) {
      await assert.rejects(
        () => authService.loginAdmin({ username: "omar", password: "wrong" }),
        (err) => err.statusCode === 401
      );
    }

    await assert.rejects(
      () => authService.loginAdmin({ username: "omar", password: "OldPass@123" }),
      (err) => err.statusCode === 429
    );

    store.set("admin_ver:u1", "0");
    await authService.confirmPasswordReset({ token: rawToken, password: "NewStrong@Password1" });
    assert.equal(userDoc.tokenVersion, 1);
    assert.equal(store.has("admin_ver:u1"), false);

    Module._load = origLoad;
  });
});
