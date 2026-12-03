const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth");
const rateLimit = require("../middlewares/rateLimit");
const validateInputs = require("../middlewares/validateInputs");
const validator = require("../utils/validator");
const adminController = require("../controllers/admin.controller");
const profileController = require("../controllers/profile.controller");

router.route("/team").get(profileController.getPublicTeam);
router.route("/session").get(auth.verifyToken, adminController.authtest);

router
  .route("/login")
  .post(
    rateLimit.loginRateLimiter,
    validator.loginValidator(),
    validateInputs,
    adminController.Login
  );

router.route("/logout").post(auth.verifyToken, adminController.Logout);

router
  .route("/forgot-password")
  .post(
    rateLimit.passwordResetRateLimiter,
    validator.forgotPasswordValidator(),
    validateInputs,
    adminController.forgotPassword
  );

router
  .route("/reset-password")
  .post(
    rateLimit.passwordResetRateLimiter,
    validator.resetPasswordValidator(),
    validateInputs,
    adminController.resetPassword
  );

module.exports = router;
