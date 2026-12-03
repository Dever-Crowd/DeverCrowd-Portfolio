const errorHandler = require("../utils/errorHandler");
const sortTasks = require("../utils/SortingTasks");
const httpResponse = require("../utils/httpResponse");
const asyncWrapper = require("../middlewares/asyncWrapper");
const Admin = require("../models/admin.schema");
const cache = require("../utils/cache");
const profileService = require("../services/profile.service");

const { PUBLIC_TEAM_CACHE_KEY } = profileService;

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

const getAllProfiles = asyncWrapper(async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 100);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const skip = limit * (page - 1);
  const admins = await Admin.find()
    .limit(limit)
    .skip(skip)
    .select("-password -token -resetPasswordTokenHash -resetPasswordExpiresAt -__v")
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
    .select("-password -token -resetPasswordTokenHash -resetPasswordExpiresAt -__v")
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
        httpResponse.message.userNotFound,
        httpResponse.status.notfound
      )
    );
  }
  const userObj = user.toObject();
  if (Array.isArray(userObj.tasks) && userObj.tasks.length > 0) {
    userObj.tasks = sortTasks(userObj.tasks);
  }
  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.getSingleUser,
    data: {
      user: userObj,
    },
  });
});

const editProfile = asyncWrapper(async (req, res) => {
  const targetId = req.params.id || req.user.id;
  const result = await profileService.updateProfileById({
    actor: req.user,
    targetId,
    payload: req.body,
    file: req.file || null,
  });

  res.json({
    status: httpResponse.status.ok,
    message: "Profile updated successfully",
    data: result,
  });
});

const deleteProfile = asyncWrapper(async (req, res) => {
  const result = await profileService.deleteProfileById({
    actor: req.user,
    targetId: req.params.id,
    authHeader: req.headers.authorization,
  });

  res.json({
    status: httpResponse.status.ok,
    message: "Profile deleted",
    data: result,
  });
});

module.exports = {
  getPublicTeam,
  getAllProfiles,
  getSingleProfile,
  editProfile,
  deleteProfile,
};
