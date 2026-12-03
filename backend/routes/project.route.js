const projectController = require("../controllers/project.controller");
const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth");
const roles = require("../utils/roles");
const validator = require("../utils/validator");
const validatorMiddleware = require("../middlewares/validatorMiddleware");
const upload = require("../middlewares/upload");

const { check } = require("express-validator");

const projectUpload = upload.fields([
  { name: "pic", maxCount: 1 },
  { name: "images", maxCount: 15 },
]);

router
  .route("/")
  .get(auth.isauth, projectController.getProjects)
  .post(
    auth.verifyToken,
    auth.allowedTo(roles.ceo, roles.cto),
    projectUpload,
    projectController.createProject,
  );

router
  .route("/:id")
  .get(
    validatorMiddleware.validateMongoId("id"),
    auth.isauth,
    projectController.singleProject,
  )
  .patch(
    auth.verifyToken,
    validatorMiddleware.validateMongoId("id"),
    auth.allowedTo(roles.ceo, roles.cto),
    projectUpload,
    projectController.updateProject,
  )
  .delete(
    auth.verifyToken,
    validatorMiddleware.validateMongoId("id"),
    auth.allowedTo(roles.ceo, roles.cto),
    projectController.delProject,
  );

module.exports = router;
