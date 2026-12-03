const SiteStats = require("../models/siteStats.schema");
const Log = require("../models/log.schema");
const httpResponse = require("../utils/httpResponse");
const errorHandler = require("../utils/errorHandler");
const cache = require("../utils/cache");

const HERO_STATS_KEY = "hero_stats";
const PUBLIC_STATS_CACHE_KEY = "cache:site:stats";
const DEFAULT_STATS = {
  projects: 0,
  customers: 0,
  yrsExp: 0,
  industries: 0,
};

function sanitizeStatValue(value, fieldName) {
  const num = Number(value);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 0 || num > 1_000_000) {
    throw errorHandler.create(
      `${fieldName} must be an integer between 0 and 1000000`,
      httpResponse.status.badrequest
    );
  }
  return num;
}

async function getPublicStats() {
  return cache.getOrSet(PUBLIC_STATS_CACHE_KEY, 300, async () => {
    const doc = await SiteStats.findOne({ key: HERO_STATS_KEY })
      .select("projects customers yrsExp industries -_id")
      .lean();
    console.log("HERO_STATS_KEY:", HERO_STATS_KEY);
    console.log("DATABASE DOCUMENT:", doc);
    if (!doc) return { ...DEFAULT_STATS };
    return {
      projects: doc.projects ?? DEFAULT_STATS.projects,
      customers: doc.customers ?? DEFAULT_STATS.customers,
      yrsExp: doc.yrsExp ?? DEFAULT_STATS.yrsExp,
      industries: doc.industries ?? DEFAULT_STATS.industries,
    };
  });
}

async function updateStats(body, actor) {
  const fields = {
    projects: sanitizeStatValue(body.projects, "projects"),
    customers: sanitizeStatValue(body.customers, "customers"),
    yrsExp: sanitizeStatValue(body.yrsExp, "yrsExp"),
    industries: sanitizeStatValue(body.industries, "industries"),
  };

  const updated = await SiteStats.findOneAndUpdate(
    { key: HERO_STATS_KEY },
    { $set: { key: HERO_STATS_KEY, ...fields } },
    { new: true, upsert: true, runValidators: true }
  ).lean();

  if (actor?.id) {
    await new Log({
      user_id: actor.id,
      log_for: "Stats",
      description: `Hero stats updated by ${actor.username}`,
    }).save();
  }


  await cache.delKeys(PUBLIC_STATS_CACHE_KEY);

  return {
    projects: updated.projects,
    customers: updated.customers,
    yrsExp: updated.yrsExp,
    industries: updated.industries,
  };
}

module.exports = {
  PUBLIC_STATS_CACHE_KEY,
  DEFAULT_STATS,
  getPublicStats,
  updateStats,
};
