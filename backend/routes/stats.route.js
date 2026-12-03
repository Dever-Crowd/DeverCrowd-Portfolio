const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth");
const { PRIVILEGED_ROLES } = require("../utils/rolePermissions");
const validator = require("../utils/validator");
const validateInputs = require("../middlewares/validateInputs");
const statsController = require("../controllers/stats.controller");

router
  .route("/")
  .get(statsController.getStats)
  .patch(
    auth.verifyToken,
    auth.allowedTo(...PRIVILEGED_ROLES),
    validator.statsValidator(),
    validateInputs,
    statsController.updateStats
  )
  .put(
    auth.verifyToken,
    auth.allowedTo(...PRIVILEGED_ROLES),
    validator.statsValidator(),
    validateInputs,
    statsController.updateStats
  );

module.exports = router;
