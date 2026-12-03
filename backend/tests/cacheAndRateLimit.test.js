const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Module = require("module");

describe("Redis cache utility & distributed rate-limit store", () => {
  it("getOrSet returns cached value on hit and fetches on miss", async () => {
    const store = new Map();
    const mockRedis = {
      isReady: true,
      async get(k) {
        return store.get(k) ?? null;
      },
      async set(k, v) {
        store.set(k, v);
      },
      async del(keys) {
        for (const k of [].concat(keys)) store.delete(k);
      },
      async *scanIterator({ MATCH }) {
        const prefix = MATCH.replace(/\*$/, "");
        for (const k of store.keys()) {
          if (k.startsWith(prefix)) yield k;
        }
      },
    };

    const origLoad = Module._load;
    Module._load = function (req) {
      if (req.endsWith("config/redis")) return mockRedis;
      return origLoad.apply(this, arguments);
    };

    delete require.cache[require.resolve("../utils/cache")];
    const cache = require("../utils/cache");

    let calls = 0;
    const first = await cache.getOrSet("cache:pricing:public", 60, async () => {
      calls += 1;
      return [{ id: 1 }];
    });
    const second = await cache.getOrSet("cache:pricing:public", 60, async () => {
      calls += 1;
      return [{ id: 2 }];
    });

    assert.equal(calls, 1);
    assert.deepEqual(first, [{ id: 1 }]);
    assert.deepEqual(second, [{ id: 1 }]);

    await cache.invalidatePrefix("cache:pricing:");
    assert.equal(store.has("cache:pricing:public"), false);

    Module._load = origLoad;
  });

  it("RedisRateLimitStore increments, decrements, and falls back when Redis is offline", async () => {
    const origLoad = Module._load;
    Module._load = function (req) {
      if (req.endsWith("config/redis")) return { isReady: false };
      return origLoad.apply(this, arguments);
    };

    delete require.cache[require.resolve("../middlewares/rateLimit")];
    const { RedisRateLimitStore } = require("../middlewares/rateLimit");

    const store = new RedisRateLimitStore("rl:test:");
    store.init({ windowMs: 10_000 });

    const r1 = await store.increment("1.2.3.4");
    const r2 = await store.increment("1.2.3.4");
    assert.equal(r1.totalHits, 1);
    assert.equal(r2.totalHits, 2);

    await store.decrement("1.2.3.4");
    const r3 = await store.increment("1.2.3.4");
    assert.equal(r3.totalHits, 2);

    await store.resetKey("1.2.3.4");
    const r4 = await store.increment("1.2.3.4");
    assert.equal(r4.totalHits, 1);

    Module._load = origLoad;
  });
});
