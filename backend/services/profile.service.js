const bcrypt = require("bcryptjs");
const Admin = require("../models/admin.schema");
const errorHandler = require("../utils/errorHandler");
const httpResponse = require("../utils/httpResponse");
const { generateJWT, blacklistJWT } = require("../utils/JWThandler");
const cache = require("../utils/cache");
const { invalidateAdminSessionCache } = require("../middlewares/auth");
const { deleteCloudinaryAssets } = require("../utils/cloudinaryMedia");
const {
  ADMIN_MANAGER_ROLES,
  canManageTargetAdmin,
  canAssignRole,
} = require("../utils/rolePermissions");

const PUBLIC_TEAM_CACHE_KEY = "cache:team:public";

function sanitizeAdmin(adminDoc) {
  const obj =
    typeof adminDoc.toObject === "function" ? adminDoc.toObject() : { ...adminDoc };
  delete obj.password;
  delete obj.token;
  delete obj.resetPasswordTokenHash;
  delete obj.resetPasswordExpiresAt;
  delete obj.__v;
  return obj;
}

async function updateProfileById({ actor, targetId, payload = {}, file = null }) {
  const profile = await Admin.findById(targetId);
  if (!profile) {
    throw errorHandler.create(
      httpResponse.message.userNotFound,
      httpResponse.status.notfound
    );
  }

  if (!canManageTargetAdmin(actor?.role, actor?.id, profile._id, profile.role)) {
    throw errorHandler.create(
      httpResponse.message.unauthorized,
      httpResponse.status.unauthorized
    );
  }

  const isSelf = String(actor?.id) === String(profile._id);
  const { username, nickname, email, role, password, currentPassword } = payload;

  if (role !== undefined && role !== profile.role) {
    if (
      isSelf ||
      !ADMIN_MANAGER_ROLES.includes(actor?.role) ||
      !canAssignRole(actor?.role, role)
    ) {
      throw errorHandler.create(
        httpResponse.message.unauthorized,
        httpResponse.status.unauthorized
      );
    }
  }

  const conflictConditions = [];
  if (typeof username === "string" && username.trim() && username.trim() !== profile.username) {
    conflictConditions.push({ username: username.trim() });
  }
  if (typeof email === "string" && email.trim() && email.trim() !== profile.email) {
    conflictConditions.push({ email: email.trim() });
  }

  if (conflictConditions.length > 0) {
    const conflict = await Admin.findOne({
      _id: { $ne: profile._id },
      $or: conflictConditions,
    })
      .select("_id")
      .lean();
    if (conflict) {
      throw errorHandler.create(
        "Username or email already in use",
        httpResponse.status.conflict
      );
    }
  }

  let credentialsChanged = false;
  let tokenPayloadChanged = false;
  let oldPic = null;

  if (typeof username === "string" && username.trim() && username.trim() !== profile.username) {
    profile.username = username.trim();
    tokenPayloadChanged = true;
  }
  if (typeof nickname === "string" && nickname.trim()) {
    profile.nickname = nickname.trim();
  }
  if (typeof email === "string" && email.trim()) {
    profile.email = email.trim();
  }
  if (role !== undefined && role !== profile.role) {
    profile.role = role;
    profile.tokenVersion = (profile.tokenVersion || 0) + 1;
    credentialsChanged = true;
    tokenPayloadChanged = true;
  }
  if (typeof password === "string" && password.length > 0) {
    if (isSelf) {
      if (typeof currentPassword !== "string" || !currentPassword) {
        throw errorHandler.create(
          "Current password is required to set a new password",
          httpResponse.status.badrequest
        );
      }
      const isCurrentValid = await bcrypt.compare(currentPassword, profile.password);
      if (!isCurrentValid) {
        throw errorHandler.create(
          httpResponse.message.wrongPassword,
          httpResponse.status.badrequest
        );
      }
    }
    profile.password = await bcrypt.hash(password, 12);
    profile.tokenVersion = (profile.tokenVersion || 0) + 1;
    credentialsChanged = true;
    tokenPayloadChanged = true;
  }
  if (file?.path) {
    oldPic = profile.pic;
    profile.pic = file.path;
    tokenPayloadChanged = true;
  }

  let refreshedToken = null;
  if (isSelf && tokenPayloadChanged) {
    refreshedToken = await generateJWT({
      id: profile._id,
      username: profile.username,
      role: profile.role,
      pic: profile.pic,
      tokenVersion: profile.tokenVersion || 0,
    });
    profile.token = refreshedToken;
  }

  await profile.save();

  if (oldPic && oldPic !== profile.pic) {
    await deleteCloudinaryAssets(oldPic);
  }

  await cache.delKeys(PUBLIC_TEAM_CACHE_KEY);
  if (credentialsChanged) {
    await invalidateAdminSessionCache(profile._id);
  }

  return {
    user: sanitizeAdmin(profile),
    token: refreshedToken,
  };
}

async function deleteProfileById({ actor, targetId, authHeader }) {
  const profile = await Admin.findById(targetId);
  if (!profile) {
    throw errorHandler.create(
      httpResponse.message.userNotFound,
      httpResponse.status.notfound
    );
  }

  if (!canManageTargetAdmin(actor?.role, actor?.id, profile._id, profile.role)) {
    throw errorHandler.create(
      httpResponse.message.unauthorized,
      httpResponse.status.unauthorized
    );
  }

  const isSelfDelete = String(actor?.id) === String(profile._id);

  if (profile.token) {
    await blacklistJWT(profile.token);
  }
  if (isSelfDelete && authHeader) {
    await blacklistJWT(authHeader);
  }

  await Admin.findByIdAndDelete(targetId);
  if (profile.pic) {
    await deleteCloudinaryAssets(profile.pic);
  }

  await Promise.all([
    invalidateAdminSessionCache(targetId),
    cache.delKeys(PUBLIC_TEAM_CACHE_KEY),
  ]);

  return { deletedSelf: isSelfDelete };
}

module.exports = {
  PUBLIC_TEAM_CACHE_KEY,
  updateProfileById,
  deleteProfileById,
};
