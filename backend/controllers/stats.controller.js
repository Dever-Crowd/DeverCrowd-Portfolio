const httpResponse = require("../utils/httpResponse");
const asyncWrapper = require("../middlewares/asyncWrapper");
const statsService = require("../services/stats.service");

const getStats = asyncWrapper(async (req, res) => {
  const stats = await statsService.getPublicStats();
  res.json({
    status: httpResponse.status.ok,
    message: "Site stats fetched successfully",
    data: { stats },
  });
});

const updateStats = asyncWrapper(async (req, res) => {
  const stats = await statsService.updateStats(req.body, req.user);
  res.json({
    status: httpResponse.status.ok,
    message: "Site stats updated successfully",
    data: { stats },
  });
});

module.exports = {
  getStats,
  updateStats,
};
