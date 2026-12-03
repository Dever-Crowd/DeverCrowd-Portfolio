const rateLimit = require("express-rate-limit");
const redis = require("../config/redis");

/**
 * Distributed Redis store for express-rate-limit v7 with graceful
 * in-memory fallback when Redis is unavailable.
 */
class RedisRateLimitStore {
  constructor(prefix = "rl:") {
    this.prefix = prefix;
    this.windowMs = 60_000;
    this.fallback = new Map();
  }

  init(options) {
    this.windowMs = options.windowMs;
  }

  _key(key) {
    return `${this.prefix}${key}`;
  }

  async increment(key) {
    const namespaced = this._key(key);

    if (redis.isReady) {
      try {
        const totalHits = await redis.incr(namespaced);
        if (totalHits === 1) {
          await redis.pExpire(namespaced, this.windowMs);
        }
        const ttlMs = await redis.pTTL(namespaced);
        const resetTime = new Date(
          Date.now() + (ttlMs > 0 ? ttlMs : this.windowMs)
        );
        return { totalHits, resetTime };
      } catch {}
    }

    const now = Date.now();
    const entry = this.fallback.get(namespaced);
    if (!entry || entry.resetAt <= now) {
      const resetAt = now + this.windowMs;
      this.fallback.set(namespaced, { hits: 1, resetAt });
      return { totalHits: 1, resetTime: new Date(resetAt) };
    }
    entry.hits += 1;
    return { totalHits: entry.hits, resetTime: new Date(entry.resetAt) };
  }

  async decrement(key) {
    const namespaced = this._key(key);
    if (redis.isReady) {
      try {
        await redis.decr(namespaced);
        return;
      } catch {}
    }
    const entry = this.fallback.get(namespaced);
    if (entry && entry.hits > 0) {
      entry.hits -= 1;
    }
  }

  async resetKey(key) {
    const namespaced = this._key(key);
    if (redis.isReady) {
      try {
        await redis.del(namespaced);
      } catch {}
    }
    this.fallback.delete(namespaced);
  }
}

const formRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 60,
  store: new RedisRateLimitStore("rl:form:"),
  message: {
    status: 429,
    message: "Too many requests. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  store: new RedisRateLimitStore("rl:login:"),
  message: {
    status: 429,
    message: "Too many login attempts. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const passwordResetRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  store: new RedisRateLimitStore("rl:reset:"),
  message: {
    status: 429,
    message: "Too many password reset requests. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  RedisRateLimitStore,
  formRateLimiter,
  loginRateLimiter,
  passwordResetRateLimiter,
};
