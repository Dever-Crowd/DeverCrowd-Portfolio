const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const Admin = require("../models/admin.schema");
const redis = require("../config/redis");
const JWThandler = require("../utils/JWThandler");
const errorHandler = require("../utils/errorHandler");
const httpResponse = require("../utils/httpResponse");
const { sendPasswordResetEmail } = require("../config/mailer");
const { enqueueEmailJob } = require("../utils/emailQueue");
const { invalidateAdminSessionCache } = require("../middlewares/auth");
const cache = require("../utils/cache");

const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_SECONDS = 15 * 60;
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  crypto.randomBytes(24).toString("hex"),
  10
);

const loginFailKey = (username) =>
  `login_fail:${String(username).trim().toLowerCase()}`;

async function getFailedLoginAttempts(username) {
  try {
    if (!redis.isReady) return 0;
    const raw = await redis.get(loginFailKey(username));
    return Number(raw) || 0;
  } catch {
    return 0;
  }
}

async function recordFailedLoginAttempt(username) {
  try {
    if (!redis.isReady) return;
    const key = loginFailKey(username);
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, LOGIN_LOCKOUT_SECONDS);
    }
  } catch {}
}

async function clearFailedLoginAttempts(username) {
  try {
    if (!redis.isReady) return;
    await redis.del(loginFailKey(username));
  } catch {}
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hashResetToken(rawToken) {
  return crypto.createHash("sha256").update(String(rawToken)).digest("hex");
}

async function loginAdmin({ username, password }) {
  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    !username.trim() ||
    !password ||
    password.length > 128
  ) {
    throw errorHandler.create(
      httpResponse.message.invalidCredentials,
      httpResponse.status.unauthorized
    );
  }

  const normalizedUsername = username.trim();
  const failedAttempts = await getFailedLoginAttempts(normalizedUsername);
  if (failedAttempts >= MAX_LOGIN_ATTEMPTS) {
    throw errorHandler.create(
      "Too many failed login attempts. Please try again later.",
      429
    );
  }

  const user = await Admin.findOne({ username: normalizedUsername });
  const targetHash = user ? user.password : DUMMY_PASSWORD_HASH;
  const matchedPassword = await bcrypt.compare(password, targetHash);

  if (!user || !matchedPassword) {
    await recordFailedLoginAttempt(normalizedUsername);
    throw errorHandler.create(
      httpResponse.message.invalidCredentials,
      httpResponse.status.unauthorized
    );
  }

  await clearFailedLoginAttempts(normalizedUsername);

  const token = await JWThandler.generateJWT({
    username: user.username,
    role: user.role,
    id: user._id,
    pic: user.pic,
    tokenVersion: user.tokenVersion || 0,
  });

  return { token, username: user.username };
}

async function registerAdmin({ username, password, role, nickname, email, pic }) {
  const existingAdmin = await Admin.findOne({
    $or: [{ username }, { email }],
  });
  if (existingAdmin) {
    throw errorHandler.create(
      httpResponse.message.userExist,
      httpResponse.status.conflict
    );
  }

  const passwordHashing = await bcrypt.hash(password, 12);
  const newAdmin = new Admin({
    username,
    nickname,
    password: passwordHashing,
    role,
    email,
    pic,
  });

  const token = await JWThandler.generateJWT({
    id: newAdmin._id,
    username: newAdmin.username,
    role: newAdmin.role,
    pic: newAdmin.pic,
    tokenVersion: 0,
  });
  newAdmin.token = token;
  await newAdmin.save();

  await cache.delKeys("cache:team:public");
  return newAdmin;
}

async function logoutAdmin(token) {
  if (!token) {
    throw errorHandler.create(
      httpResponse.message.invalidToken,
      httpResponse.status.badrequest
    );
  }
  await JWThandler.blacklistJWT(token);
}

async function requestPasswordReset({ email, locale }) {
  if (typeof email !== "string" || !email.trim()) return;

  const cleanEmail = email.trim();
  const user = await Admin.findOne({
    email: new RegExp(`^${escapeRegExp(cleanEmail)}$`, "i"),
  });
  if (!user) return;

  const rawToken = crypto.randomBytes(32).toString("hex");
  user.resetPasswordTokenHash = hashResetToken(rawToken);
  user.resetPasswordExpiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
  await user.save();

  const safeLocale = locale === "ar" ? "ar" : "en";
  const baseOrigin = (
    process.env.ALLOWED_ORIGIN || "http://localhost:3000"
  ).replace(/\/$/, "");
  const resetUrl = `${baseOrigin}/${safeLocale}/reset-password?token=${rawToken}`;

  enqueueEmailJob("password-reset", () =>
    sendPasswordResetEmail({
      name: user.nickname || user.username,
      email: user.email,
      resetUrl,
    })
  );
}

async function confirmPasswordReset({ token, password }) {
  if (typeof token !== "string" || typeof password !== "string") {
    throw errorHandler.create(
      "Reset link is invalid or has expired",
      httpResponse.status.badrequest
    );
  }

  const tokenHash = hashResetToken(token.trim());
  const user = await Admin.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  });

  if (!user) {
    throw errorHandler.create(
      "Reset link is invalid or has expired",
      httpResponse.status.badrequest
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);
  if (user.token) {
    await JWThandler.blacklistJWT(user.token);
  }

  user.password = passwordHash;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  user.resetPasswordTokenHash = null;
  user.resetPasswordExpiresAt = null;
  await user.save();

  await Promise.all([
    clearFailedLoginAttempts(user.username),
    invalidateAdminSessionCache(user._id),
  ]);
}

module.exports = {
  loginAdmin,
  registerAdmin,
  logoutAdmin,
  requestPasswordReset,
  confirmPasswordReset,
};
