const httpResponse = require("../utils/httpResponse");
const asyncWrapper = require("../middlewares/asyncWrapper");
const pricingService = require("../services/pricing.service");

const getPublic = asyncWrapper(async (req, res) => {
  const plans = await pricingService.listPublicPlans();
  res.json({
    status: httpResponse.status.ok,
    message: "Pricing plans fetched",
    data: { plans },
  });
});

const getAll = asyncWrapper(async (req, res) => {
  const plans = await pricingService.listAllPlans();
  res.json({
    status: httpResponse.status.ok,
    message: "All pricing plans",
    data: { plans },
  });
});

const createPlan = asyncWrapper(async (req, res) => {
  const plan = await pricingService.createPlan(req.body, req.user);
  res.status(201).json({
    status: httpResponse.status.created,
    message: "Plan created",
    data: { plan },
  });
});

const updatePlan = asyncWrapper(async (req, res) => {
  const plan = await pricingService.updatePlan(req.params.id, req.body, req.user);
  res.json({
    status: httpResponse.status.ok,
    message: "Plan updated",
    data: { plan },
  });
});

const deletePlan = asyncWrapper(async (req, res) => {
  await pricingService.deletePlan(req.params.id);
  res.json({
    status: httpResponse.status.ok,
    message: "Plan deleted",
    data: null,
  });
});

module.exports = {
  getPublic,
  getAll,
  createPlan,
  updatePlan,
  deletePlan,
};
