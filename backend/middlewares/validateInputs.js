const { validationResult } = require("express-validator");

const validateInputs = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const list = errors.array();
    return res.status(400).json({
      status: "fail",
      message: list[0]?.msg || "Validation failed",
      errors: list,
    });
  }
  next();
};

module.exports = validateInputs;