const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth");
const { PRIVILEGED_ROLES } = require("../utils/rolePermissions");
const pricingController = require("../controllers/pricing.controller");
const validatorMiddleware = require("../middlewares/validatorMiddleware");

router.get("/", pricingController.getPublic);

router.get(
  "/manage/all",
  auth.verifyToken,
  auth.allowedTo(...PRIVILEGED_ROLES),
  pricingController.getAll
);

router.post(
  "/manage",
  auth.verifyToken,
  auth.allowedTo(...PRIVILEGED_ROLES),
  pricingController.createPlan
);

router.patch(
  "/manage/:id",
  auth.verifyToken,
  auth.allowedTo(...PRIVILEGED_ROLES),
  validatorMiddleware.validateMongoId("id"),
  pricingController.updatePlan
);

router.delete(
  "/manage/:id",
  auth.verifyToken,
  auth.allowedTo(...PRIVILEGED_ROLES),
  validatorMiddleware.validateMongoId("id"),
  pricingController.deletePlan
);

module.exports = router;
