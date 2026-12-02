const rateLimit = require("express-rate-limit");
const formRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 60,
  message: {
    status: 429,
    message: "Too many requests. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  formRateLimiter,
};
// نحن غرابا عك عك  
