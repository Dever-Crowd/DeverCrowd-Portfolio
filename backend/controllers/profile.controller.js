const errorHandler = require("../utils/errorHandler");
const sortTasks = require("../utils/SortingTasks");
const httpResponse = require("../utils/httpResponse");
const asyncWrapper = require("../middlewares/asyncWrapper");
const Admin = require("../models/admin.schema");
const { blacklistJWT } = require("../utils/JWThandler");
const cache = require("../utils/cache");
const { invalidateAdminSessionCache } = require("../middlewares/auth");

const PUBLIC_TEAM_CACHE_KEY = "cache:team:public";

const getPublicTeam = asyncWrapper(async (req, res) => {
  const admins = await cache.getOrSet(PUBLIC_TEAM_CACHE_KEY, 300, () =>
    Admin.find().limit(50).select("_id nickname role pic").lean()
  );

  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.getAllUsers,
    data: { admins },
  });
});

const getAllProfiles = asyncWrapper(async (req, res, next) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 100);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const skip = limit * (page - 1);
  const admins = await Admin.find()
    .limit(limit)
    .skip(skip)
    .select("-password -token -_v")
    .populate([
      {
        path: "tasks",
        select: "title deadline priority",
      },
      {
        path: "comments",
        select: "username userId commentText",
      },
    ]);
  const sortedAdmins = sortTasks(admins);
  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.getAllUsers,
    data: { admins: sortedAdmins },
  });
});

const getSingleProfile = asyncWrapper(async (req, res, next) => {
  const id = req.params.id || req.user.id;
  const user = await Admin.findById(id)
    .select("-password -token -_v")
    .populate([
      {
        path: "tasks",
        select: "title description type deadline status references priority",
      },
      {
        path: "comments",
        select: "username userId commentText",
      },
    ]);

  if (!user) {
    return next(
      errorHandler.create(
        httpResponse.status.notfound,
        httpResponse.message.userNotFound,
      ),
    );
  }
  const sortedTasks = sortTasks(user);
  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.getSingleUser,
    data: {
      user: sortedTasks,
    },
  });
});

const editProfile = asyncWrapper(async (req, res, next) => {
  const { username, email, nickname, password, confirm_password } = req.body
})

const deleteProfile = asyncWrapper(async (req, res, next) => {
  const id = req.params.id;

  const profile = await Admin.findById(id);
  if (!profile) {
    return next(
      errorHandler.create(
        httpResponse.message.userNotFound,
        httpResponse.status.notfound,
      ),
    );
  }

  const isSelfDelete = String(req.user?.id) === String(profile._id);

  if (profile.token) {
    await blacklistJWT(profile.token);
  }
  if (isSelfDelete && req.headers.authorization) {
    await blacklistJWT(req.headers.authorization);
  }

  await Admin.findByIdAndDelete(id);
  await Promise.all([
    invalidateAdminSessionCache(id),
    cache.delKeys(PUBLIC_TEAM_CACHE_KEY),
  ]);

  res.json({
    status: httpResponse.status.ok,
    message: "Profile deleted",
    data: { deletedSelf: isSelfDelete },
  });
});

module.exports = {
  getPublicTeam,
  getAllProfiles,
  getSingleProfile,
  deleteProfile
};
