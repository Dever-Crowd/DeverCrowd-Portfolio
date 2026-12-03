const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth");
const validatorMiddleware = require("../middlewares/validatorMiddleware");
const rateLimit = require("../middlewares/rateLimit");
const validateInputs = require("../middlewares/validateInputs");
const upload = require("../middlewares/upload");
const { check } = require("express-validator");
const roles = require("../utils/roles");
const { PRIVILEGED_ROLES, ADMIN_MANAGER_ROLES } = require("../utils/rolePermissions");
const validator = require("../utils/validator");
const adminController = require("../controllers/admin.controller");
const profileController = require("../controllers/profile.controller");
const taskController = require("../controllers/task.controller");
const commentController = require("../controllers/comment.controller");
const messageController = require("../controllers/message.controller");

router.route("/authtest").get(auth.verifyToken, adminController.authtest);

router
  .route("/login")
  .post(
    rateLimit.loginRateLimiter,
    validator.loginValidator(),
    validateInputs,
    adminController.Login
  );

router
  .route("/register")
  .post(
    auth.verifyToken,
    auth.allowedTo(...PRIVILEGED_ROLES),
    upload.single("pic"),
    validator.registerValidator(),
    validateInputs,
    adminController.register
  );

router.route("/logout").post(auth.verifyToken, adminController.Logout);

router
  .route("/logs")
  .get(
    auth.verifyToken,
    auth.allowedTo(...PRIVILEGED_ROLES),
    adminController.GetLogs
  );




router
  .route("/message")
  .get(
    auth.verifyToken,
    auth.allowedTo(...PRIVILEGED_ROLES),
    messageController.GetMessages
  );

router
  .route("/message/:id")
  .delete(
    auth.verifyToken,
    validatorMiddleware.validateMongoId("id"),
    auth.allowedTo(...PRIVILEGED_ROLES),
    messageController.DelMessages
  );

router
  .route("/profiles")
  .get(
    auth.verifyToken,
    auth.allowedTo(...PRIVILEGED_ROLES),
    profileController.getAllProfiles
  );

router
  .route("/profiles/me")
  .get(auth.verifyToken, profileController.getSingleProfile)
  .patch(
    auth.verifyToken,
    upload.single("pic"),
    validator.updateProfileValidator(),
    validateInputs,
    profileController.editProfile
  );

router
  .route("/profiles/:id")
  .get(
    auth.verifyToken,
    validatorMiddleware.validateMongoId("id"),
    auth.allowSelfOrRoles(...PRIVILEGED_ROLES),
    profileController.getSingleProfile
  )
  .patch(
    auth.verifyToken,
    validatorMiddleware.validateMongoId("id"),
    auth.allowSelfOrRoles(...ADMIN_MANAGER_ROLES),
    upload.single("pic"),
    validator.updateProfileValidator(),
    validateInputs,
    profileController.editProfile
  )
  .delete(
    auth.verifyToken,
    validatorMiddleware.validateMongoId("id"),
    auth.allowSelfOrRoles(...ADMIN_MANAGER_ROLES),
    profileController.deleteProfile
  );

router
  .route("/tasks")
  .get(auth.verifyToken, taskController.getAllTasks)
  .post(
    auth.verifyToken,
    auth.allowedTo(...PRIVILEGED_ROLES),
    validator.taskValidtor(),
    validateInputs,
    taskController.createTask
  );

router
  .route("/tasks/:id")
  .put(
    auth.verifyToken,
    validatorMiddleware.validateMongoId("id"),
    validator.updateTaskValidator(),
    validateInputs,
    taskController.updateTask
  )
  .patch(
    auth.verifyToken,
    validatorMiddleware.validateMongoId("id"),
    validator.updateTaskValidator(),
    validateInputs,
    taskController.updateTask
  )
  .delete(
    auth.verifyToken,
    validatorMiddleware.validateMongoId("id"),
    auth.allowedTo(...PRIVILEGED_ROLES),
    taskController.deleteTask
  );

router
  .route("/comments")
  .get(auth.verifyToken, commentController.getAllComments)
  .post(
    auth.verifyToken,
    validator.commentValidtor(),
    validateInputs,
    commentController.postComment
  );
router
  .route("/comments/:id")
  .delete(
    auth.verifyToken,
    validatorMiddleware.validateMongoId("id"),
    commentController.deleteComment
  );

module.exports = router;
