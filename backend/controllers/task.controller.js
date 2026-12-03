const errorHandler = require("../utils/errorHandler");
const sortTasks = require("../utils/SortingTasks");
const Task = require("../models/task.schema");
const httpResponse = require("../utils/httpResponse");
const asyncWrapper = require("../middlewares/asyncWrapper");
const Admin = require("../models/admin.schema");
const { PRIVILEGED_ROLES } = require("../utils/rolePermissions");

const ASSIGNEE_SELECT = "_id username nickname role pic";

const getAllTasks = asyncWrapper(async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 100);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const skip = limit * (page - 1);

  const isPrivileged = PRIVILEGED_ROLES.includes(req.user?.role);
  const filter = isPrivileged ? {} : { assignedTo: req.user?.id };

  const tasks = await Task.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip)
    .populate("assignedTo", ASSIGNEE_SELECT)
    .lean();

  const sortedTasks = sortTasks(tasks);
  res.json({
    status: httpResponse.status.ok,
    message: "Tasks fetched successfully.",
    data: { tasks: sortedTasks },
  });
});

const updateTask = asyncWrapper(async (req, res, next) => {
  const id = req.params.id;
  const {
    title,
    description,
    deadline,
    assignedTo,
    status,
    references,
    type,
    priority,
  } = req.body;

  const existingTask = await Task.findById(id);
  if (!existingTask) {
    return next(
      errorHandler.create(
        httpResponse.message.taskNotFound,
        httpResponse.status.notfound
      )
    );
  }

  const isPrivileged = PRIVILEGED_ROLES.includes(req.user?.role);
  const isAssignee = (existingTask.assignedTo || []).some(
    (uid) => String(uid) === String(req.user?.id)
  );

  if (!isPrivileged) {
    if (!isAssignee) {
      return next(
        errorHandler.create(
          httpResponse.message.unauthorized,
          httpResponse.status.unauthorized
        )
      );
    }
    const hasRestrictedFields = [
      title,
      description,
      deadline,
      assignedTo,
      references,
      type,
      priority,
    ].some((v) => v !== undefined);
    if (hasRestrictedFields) {
      return next(
        errorHandler.create(
          httpResponse.message.unauthorized,
          httpResponse.status.unauthorized
        )
      );
    }
  }

  const prevAssignees = (existingTask.assignedTo || []).map(String);
  const nextAssignees = Array.isArray(assignedTo)
    ? Array.from(new Set(assignedTo.map(String)))
    : prevAssignees;

  const prevCompleted = existingTask.status === "completed";
  const nextStatus = status !== undefined ? status : existingTask.status;
  const nextCompleted = nextStatus === "completed";

  const updateFields = {};
  if (title !== undefined) updateFields.title = title;
  if (description !== undefined) updateFields.description = description;
  if (deadline !== undefined) updateFields.deadline = deadline;
  if (assignedTo !== undefined) updateFields.assignedTo = nextAssignees;
  if (status !== undefined) updateFields.status = status;
  if (references !== undefined) updateFields.references = references;
  if (type !== undefined) updateFields.type = type;
  if (priority !== undefined) updateFields.priority = priority;

  const newtask = await Task.findByIdAndUpdate(id, updateFields, {
    new: true,
    runValidators: true,
  }).populate("assignedTo", ASSIGNEE_SELECT);

  if (assignedTo !== undefined) {
    const prevSet = new Set(prevAssignees);
    const nextSet = new Set(nextAssignees);
    const removed = prevAssignees.filter((uid) => !nextSet.has(uid));
    const added = nextAssignees.filter((uid) => !prevSet.has(uid));

    if (removed.length > 0) {
      await Admin.updateMany(
        { _id: { $in: removed }, tasksNumber: { $gt: 0 } },
        { $inc: { tasksNumber: -1 } }
      );
    }
    if (added.length > 0) {
      await Admin.updateMany(
        { _id: { $in: added } },
        { $inc: { tasksNumber: 1 } }
      );
    }
  }

  if (prevCompleted !== nextCompleted && nextAssignees.length > 0) {
    if (nextCompleted) {
      await Admin.updateMany(
        { _id: { $in: nextAssignees } },
        { $inc: { tasksDone: 1 } }
      );
    } else {
      await Admin.updateMany(
        { _id: { $in: nextAssignees }, tasksDone: { $gt: 0 } },
        { $inc: { tasksDone: -1 } }
      );
    }
  }

  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.updateTask,
    data: { newtask },
  });
});

const createTask = asyncWrapper(async (req, res) => {
  const {
    title,
    description,
    deadline,
    assignedTo,
    status,
    references,
    type,
    priority,
  } = req.body;
  const uniqueAssignees = Array.isArray(assignedTo)
    ? Array.from(new Set(assignedTo.map(String)))
    : [];
  const newtask = new Task({
    title,
    description,
    deadline,
    assignedTo: uniqueAssignees,
    status,
    references,
    type,
    priority,
  });

  await newtask.save();

  if (uniqueAssignees.length > 0) {
    await Admin.updateMany(
      { _id: { $in: uniqueAssignees } },
      { $inc: { tasksNumber: 1 } }
    );
  }

  await newtask.populate("assignedTo", ASSIGNEE_SELECT);

  res.status(201).json({
    status: httpResponse.status.created,
    message: httpResponse.message.createTask,
    data: { newtask },
  });
});

const deleteTask = asyncWrapper(async (req, res, next) => {
  const id = req.params.id;
  const task = await Task.findById(id);

  if (!task) {
    const error = errorHandler.create(
      httpResponse.message.taskNotFound,
      httpResponse.status.notfound
    );
    return next(error);
  }
  const assignedTo = task.assignedTo;
  await Task.deleteOne({ _id: id });

  await Admin.updateMany(
    { _id: { $in: assignedTo }, tasksNumber: { $gt: 0 } },
    { $inc: { tasksNumber: -1 } }
  );
  if (task.status === "completed") {
    await Admin.updateMany(
      { _id: { $in: assignedTo }, tasksDone: { $gt: 0 } },
      { $inc: { tasksDone: -1 } }
    );
  }
  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.deleteTask,
  });
});

module.exports = {
  getAllTasks,
  updateTask,
  createTask,
  deleteTask,
};
