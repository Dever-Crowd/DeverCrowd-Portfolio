const Log = require("../models/log.schema");
const httpResponse = require("../utils/httpResponse");
const errorHandler = require("../utils/errorHandler");
const asyncWrapper = require("../middlewares/asyncWrapper");
const authService = require("../services/auth.service");
const { canAssignRole } = require("../utils/rolePermissions");

const Login = asyncWrapper(async (req, res) => {
  const { token, username } = await authService.loginAdmin(req.body);
  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.loginSuccess,
    data: { token, username },
  });
});

const register = asyncWrapper(async (req, res, next) => {
  const { username, password, role, nickname, email } = req.body;
  if (!canAssignRole(req.user?.role, role)) {
    return next(
      errorHandler.create(
        httpResponse.message.unauthorized,
        httpResponse.status.unauthorized
      )
    );
  }
  const pic = req.file ? req.file.path : null;
  await authService.registerAdmin({
    username,
    password,
    role,
    nickname,
    email,
    pic,
  });

  res.status(201).json({
    status: httpResponse.status.created,
    message: httpResponse.message.accountCreated,
  });
});

const Logout = asyncWrapper(async (req, res) => {
  const token = req.authToken || req.headers.authorization;
  await authService.logoutAdmin(token);
  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.logoutSuccess,
  });
});

const forgotPassword = asyncWrapper(async (req, res) => {
  await authService.requestPasswordReset(req.body);
  res.json({
    status: httpResponse.status.ok,
    message:
      "If an account matches that email, password reset instructions have been sent.",
    data: null,
  });
});

const resetPassword = asyncWrapper(async (req, res) => {
  await authService.confirmPasswordReset(req.body);
  res.json({
    status: httpResponse.status.ok,
    message: "Password has been reset successfully. Please sign in.",
    data: null,
  });
});

const GetLogs = asyncWrapper(async (req, res) => {
  const logs = await Log.find().sort({ createdAt: -1 }).limit(200).lean();
  res.json({
    status: httpResponse.status.ok,
    message: "Logs fetched successfully",
    data: { logs },
  });
});

const DelLogs = asyncWrapper(async (req, res) => {
  await Log.deleteMany({});
  res.json({
    status: httpResponse.status.ok,
    message: "Logs deleted successfully",
  });
});

const authtest = asyncWrapper(async (req, res) => {
  const token = req.authToken || req.headers.authorization;
  res.json({ message: "USER AUTHERIZED", token });
});

module.exports = {
  Login,
  Logout,
  register,
  forgotPassword,
  resetPassword,
  authtest,
  GetLogs,
  DelLogs,
};
