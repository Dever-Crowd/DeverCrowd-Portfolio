const express = require("express");
const router = express.Router();
const blogController = require("../controllers/blog.controller");
const auth = require("../middlewares/auth");
const { PRIVILEGED_ROLES } = require("../utils/rolePermissions");
const validateInputs = require("../middlewares/validateInputs");
const validatorMiddleware = require("../middlewares/validatorMiddleware");
const validator = require("../utils/validator");
const upload = require("../middlewares/upload");

router
  .route("/")
  .get(auth.isauth, blogController.getAllBlogs)
  .post(
    auth.verifyToken,
    auth.allowedTo(...PRIVILEGED_ROLES),
    upload.single("featured_image"),
    validator.blogValidation,
    validateInputs,
    blogController.createBlog
  );
router
  .route("/:slug/like")
  .post(auth.isauth, blogController.addLike)

router
  .route("/:slug")
  .get(auth.isauth, blogController.getSingleBlog)
  .patch(
    auth.verifyToken,
    auth.allowedTo(...PRIVILEGED_ROLES),
    upload.single("featured_image"),
    validator.blogValidation,
    validateInputs,
    blogController.modifyBlog
  )
  .delete(
    auth.verifyToken,
    auth.allowedTo(...PRIVILEGED_ROLES),
    blogController.deleteBlog
  );

module.exports = router;
