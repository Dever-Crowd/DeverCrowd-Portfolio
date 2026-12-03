const jwt = require("jsonwebtoken");
const redis = require("../config/redis");
const errorHandler = require("../utils/errorHandler");
const httpResponse = require("../utils/httpResponse");
const asyncWrapper = require("./asyncWrapper");
const Admin = require("../models/admin.schema");

const extractToken = (authHeader) => {
  if (typeof authHeader !== "string") return null;
  const trimmed = authHeader.trim();
  if (!trimmed) return null;
  return trimmed.startsWith("Bearer ") ? trimmed.slice(7).trim() : trimmed;
};

const ADMIN_VERSION_CACHE_TTL_SEC = 300;

const adminVersionCacheKey = (adminId) => `admin_ver:${String(adminId)}`;

const invalidateAdminSessionCache = async (adminId) => {
  if (!adminId || !redis.isReady) return;
  try {
    await redis.del(adminVersionCacheKey(adminId));
  } catch {}
};

const verifyActiveAdmin = async (token) => {
  const isBlacklisted = await redis.get(`blacklist:${token}`);
  if (isBlacklisted) return null;

  const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY, {
    algorithms: ["HS256"],
  });
  if (!decoded?.id) return null;

  let currentVersion = null;
  const cacheKey = adminVersionCacheKey(decoded.id);

  if (redis.isReady) {
    try {
      const cached = await redis.get(cacheKey);
      if (cached !== null) {
        if (cached === "DELETED") return null;
        currentVersion = Number(cached);
      }
    } catch {}
  }

  if (currentVersion === null) {
    const admin = await Admin.findById(decoded.id)
      .select("_id tokenVersion")
      .lean();
    if (!admin) {
      if (redis.isReady) {
        try {
          await redis.set(cacheKey, "DELETED", { EX: 60 });
        } catch {}
      }
      return null;
    }
    currentVersion = admin.tokenVersion || 0;
    if (redis.isReady) {
      try {
        await redis.set(cacheKey, String(currentVersion), {
          EX: ADMIN_VERSION_CACHE_TTL_SEC,
        });
      } catch {}
    }
  }

  const tokenVersion = decoded.tokenVersion || 0;
  if (currentVersion !== tokenVersion) return null;

  return decoded;
};

const isauth = asyncWrapper(async (req, res, next) => {
  const token = extractToken(req.headers.authorization);
  if (!token) return next();

  try {
    req.user = await verifyActiveAdmin(token);
  } catch (err) {
    req.user = null;
  }
  next();
});

const verifyToken = asyncWrapper(async (req, res, next) => {
  const token = extractToken(req.headers.authorization);
  if (!token) {
    return next(
      errorHandler.create(
        httpResponse.message.unauthenticated,
        httpResponse.status.unauthenticated
      )
    );
  }

  try {
    const decoded = await verifyActiveAdmin(token);
    if (!decoded) {
      return next(
        errorHandler.create(
          httpResponse.message.unauthenticated,
          httpResponse.status.unauthenticated
        )
      );
    }
    req.user = decoded;
    req.authToken = token;
    next();
  } catch (err) {
    return next(
      errorHandler.create(
        httpResponse.message.unauthenticated,
        httpResponse.status.unauthenticated
      )
    );
  }
});

const allowedTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(
        errorHandler.create(
          httpResponse.message.unauthenticated,
          httpResponse.status.unauthenticated
        )
      );
    }
    if (roles.includes(req.user.role)) {
      return next();
    }
    return next(
      errorHandler.create(
        httpResponse.message.unauthorized,
        httpResponse.status.unauthorized
      )
    );
  };
};

const allowSelfOrRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(
        errorHandler.create(
          httpResponse.message.unauthenticated,
          httpResponse.status.unauthenticated
        )
      );
    }
    const { role, id } = req.user;
    const profileId = req.params.id;
    if (String(id) === String(profileId) || roles.includes(role)) {
      return next();
    }
    return next(
      errorHandler.create(
        httpResponse.message.unauthorized,
        httpResponse.status.unauthorized
      )
    );
  };
};

module.exports = {
  verifyToken,
  allowedTo,
  allowSelfOrRoles,
  isauth,
  invalidateAdminSessionCache,
};
