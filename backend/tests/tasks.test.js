const { describe, it, afterEach } = require("node:test");
const assert = require("node:assert/strict");

const Task = require("../models/task.schema");
const Admin = require("../models/admin.schema");
const roles = require("../utils/roles");
const taskController = require("../controllers/task.controller");

function invokeController(fn, req) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        resolve({ res: this, err: null });
        return this;
      },
    };
    fn(req, res, (err) => {
      resolve({ res, err: err || null });
    });
  });
}

describe("Task controller RBAC & filtering", () => {
  const originalFind = Task.find;
  const originalFindById = Task.findById;
  const originalFindByIdAndUpdate = Task.findByIdAndUpdate;
  const originalUpdateMany = Admin.updateMany;

  afterEach(() => {
    Task.find = originalFind;
    Task.findById = originalFindById;
    Task.findByIdAndUpdate = originalFindByIdAndUpdate;
    Admin.updateMany = originalUpdateMany;
  });

  it("filters tasks by assignedTo for non-privileged roles and returns all for privileged roles", async () => {
    const capturedFilters = [];
    Task.find = (filter) => {
      capturedFilters.push(filter);
      return {
        sort: () => ({
          limit: () => ({
            skip: () => ({
              populate: () => ({
                lean: async () => [],
              }),
            }),
          }),
        }),
      };
    };

    await invokeController(taskController.getAllTasks, {
      query: {},
      user: { id: "dev-1", role: roles.fullStack },
    });
    assert.deepEqual(capturedFilters[0], { assignedTo: "dev-1" });

    await invokeController(taskController.getAllTasks, {
      query: {},
      user: { id: "founder-1", role: roles.founder },
    });
    assert.deepEqual(capturedFilters[1], {});
  });

  it("allows assigned non-privileged user to update status only, and blocks restricted fields", async () => {
    Task.findById = async () => ({
      _id: "task-1",
      status: "pending",
      assignedTo: ["dev-1"],
    });
    Task.findByIdAndUpdate = () => ({
      populate: async () => ({ _id: "task-1", status: "completed" }),
    });
    Admin.updateMany = async () => ({});

    // Allowed: status-only update by assignee
    const { res, err: nextErr } = await invokeController(taskController.updateTask, {
      params: { id: "task-1" },
      body: { status: "completed" },
      user: { id: "dev-1", role: roles.frontend },
    });
    assert.equal(nextErr, null);
    assert.equal(res.body.data.newtask.status, "completed");

    // Blocked: non-status field by non-privileged assignee
    const { err: blockedErr } = await invokeController(taskController.updateTask, {
      params: { id: "task-1" },
      body: { title: "Tampered Title" },
      user: { id: "dev-1", role: roles.frontend },
    });
    assert.ok(blockedErr);
    assert.equal(blockedErr.statusCode, 401);

    // Blocked: non-assignee non-privileged user
    const { err: otherErr } = await invokeController(taskController.updateTask, {
      params: { id: "task-1" },
      body: { status: "completed" },
      user: { id: "dev-2", role: roles.backend },
    });
    assert.ok(otherErr);
    assert.equal(otherErr.statusCode, 401);
  });
});
