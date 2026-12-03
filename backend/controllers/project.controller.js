const httpResponse = require("../utils/httpResponse");
const asyncWrapper = require("../middlewares/asyncWrapper");
const projectService = require("../services/project.service");

const getProjects = asyncWrapper(async (req, res) => {
  const projects = await projectService.listProjects({
    page: req.query.page,
    limit: req.query.limit,
    isAuthenticated: Boolean(req.user),
  });

  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.getProjects,
    data: { projects },
  });
});

const singleProject = asyncWrapper(async (req, res) => {
  const project = await projectService.getProjectById(req.params.id, {
    isAuthenticated: Boolean(req.user),
  });

  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.getProject,
    data: { project },
  });
});

const createProject = asyncWrapper(async (req, res) => {
  const project = await projectService.createProject(
    req.body,
    req.files,
    req.file
  );

  res.status(201).json({
    status: httpResponse.status.created,
    message: httpResponse.message.projectCreated,
    data: { project },
  });
});

const updateProject = asyncWrapper(async (req, res) => {
  const project = await projectService.updateProject(
    req.params.id,
    req.body,
    req.files,
    req.file
  );

  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.updateProject,
    data: { project },
  });
});

const delProject = asyncWrapper(async (req, res) => {
  await projectService.deleteProject(req.params.id);

  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.deleteProject,
  });
});

module.exports = {
  getProjects,
  createProject,
  updateProject,
  delProject,
  singleProject,
};
