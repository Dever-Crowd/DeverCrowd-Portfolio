const redis = require("../config/redis");

async function getOrSet(key, ttlSeconds, fetcher) {
  if (redis.isReady) {
    try {
      const cached = await redis.get(key);
      if (cached !== null) {
        return JSON.parse(cached);
      }
    } catch {}
  }

  const fresh = await fetcher();

  if (redis.isReady && fresh !== undefined) {
    try {
      await redis.set(key, JSON.stringify(fresh), { EX: ttlSeconds });
    } catch {}
  }

  return fresh;
}

async function delKeys(...keys) {
  const valid = keys.filter(Boolean);
  if (!redis.isReady || valid.length === 0) return;
  try {
    await redis.del(valid);
  } catch {}
}

async function invalidatePrefix(prefix) {
  if (!redis.isReady || !prefix) return;
  try {
    const keys = [];
    for await (const key of redis.scanIterator({
      MATCH: `${prefix}*`,
      COUNT: 100,
    })) {
      keys.push(key);
    }
    if (keys.length > 0) {
      await redis.del(keys);
    }
  } catch {}
}

module.exports = {
  getOrSet,
  delKeys,
  invalidatePrefix,
};
