const mongoose = require("mongoose");

const siteStatsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "hero_stats",
    },
    projects: {
      type: Number,
      required: true,
      min: 0,
      default: 5,
    },
    customers: {
      type: Number,
      required: true,
      min: 0,
      default: 3,
    },
    yrsExp: {
      type: Number,
      required: true,
      min: 0,
      default: 4,
    },
    industries: {
      type: Number,
      required: true,
      min: 0,
      default: 3,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SiteStats", siteStatsSchema, "site_stats");
