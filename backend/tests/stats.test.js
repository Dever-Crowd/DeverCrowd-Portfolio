const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Module = require("module");

describe("Stats service", () => {
  it("returns defaults when DB is empty, caches result, updates, and invalidates cache", async () => {
    const store = new Map();
    const mockRedis = {
      isReady: true,
      async get(k) { return store.get(k) ?? null; },
      async set(k, v) { store.set(k, v); },
      async del(keys) { for (const k of [].concat(keys)) store.delete(k); },
    };

    let savedDoc = null;
    const MockSiteStats = {
      findOne() {
        return {
          select() {
            return {
              async lean() { return savedDoc; },
            };
          },
        };
      },
      findOneAndUpdate(_q, update) {
        savedDoc = { ...update.$set };
        return {
          async lean() { return savedDoc; },
        };
      },
    };
    class MockLog { async save() {} }

    const origLoad = Module._load;
    Module._load = function (req) {
      if (req.endsWith("config/redis")) return mockRedis;
      if (req.endsWith("siteStats.schema")) return MockSiteStats;
      if (req.endsWith("log.schema")) return MockLog;
      return origLoad.apply(this, arguments);
    };

    delete require.cache[require.resolve("../utils/cache")];
    delete require.cache[require.resolve("../services/stats.service")];
    const statsService = require("../services/stats.service");

    const initial = await statsService.getPublicStats();
    assert.deepEqual(initial, statsService.DEFAULT_STATS);
    assert.equal(store.has(statsService.PUBLIC_STATS_CACHE_KEY), true);

    await assert.rejects(
      () => statsService.updateStats({ projects: -1, customers: 3, yrsExp: 4, industries: 3 }, { id: "u1", username: "ceo" }),
      (err) => err.statusCode === 400
    );

    const updated = await statsService.updateStats(
      { projects: 24, customers: 18, yrsExp: 6, industries: 9 },
      { id: "u1", username: "ceo" }
    );
    assert.deepEqual(updated, { projects: 24, customers: 18, yrsExp: 6, industries: 9 });
    assert.equal(store.has(statsService.PUBLIC_STATS_CACHE_KEY), false);

    const refreshed = await statsService.getPublicStats();
    assert.deepEqual(refreshed, { projects: 24, customers: 18, yrsExp: 6, industries: 9 });

    Module._load = origLoad;
  });
});
