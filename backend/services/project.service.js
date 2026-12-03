const Project = require("../models/project.schema");
const httpResponse = require("../utils/httpResponse");
const errorHandler = require("../utils/errorHandler");
const cache = require("../utils/cache");
const { deleteCloudinaryAssets } = require("../utils/cloudinaryMedia");

const PUBLIC_PROJECTS_CACHE_PREFIX = "cache:projects:public:";

function resolveProjectImages(project) {
  if (Array.isArray(project.images) && project.images.length > 0) {
    return project.images.filter(Boolean);
  }
  return project.pic ? [project.pic] : [];
}

function extractFilePaths(files, fieldName) {
  const list = files && Array.isArray(files[fieldName]) ? files[fieldName] : [];
  return list.map((file) => file?.path).filter(Boolean);
}

function resolveImagesFromManifest(rawManifest, knownUrls, uploadedGallery) {
  let parsed;
  try {
    parsed = JSON.parse(rawManifest);
  } catch {
    throw errorHandler.create(
      "Invalid imageManifest format",
      httpResponse.status.badrequest
    );
  }

  if (!Array.isArray(parsed)) {
    throw errorHandler.create(
      "imageManifest must be an array",
      httpResponse.status.badrequest
    );
  }

  const seen = new Set();
  const nextImages = [];

  for (const entry of parsed) {
    if (!entry || typeof entry !== "object") continue;

    let resolvedUrl = null;
    if (entry.type === "existing" && typeof entry.url === "string") {
      if (knownUrls.has(entry.url)) {
        resolvedUrl = entry.url;
      }
    } else if (entry.type === "new" && Number.isInteger(entry.index)) {
      resolvedUrl = uploadedGallery[entry.index] || null;
    }

    if (resolvedUrl && !seen.has(resolvedUrl)) {
      seen.add(resolvedUrl);
      nextImages.push(resolvedUrl);
    }
  }

  return nextImages;
}

function assertValidCost(cost) {
  if (cost === undefined) return;
  const numericCost = Number(cost);
  if (Number.isNaN(numericCost) || numericCost < 0) {
    throw errorHandler.create(
      "Cost must be a non-negative number",
      httpResponse.status.badrequest
    );
  }
}

async function listProjects({ page, limit, isAuthenticated }) {
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 50);
  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const skip = safeLimit * (safePage - 1);

  const fetchList = () => {
    const filter = isAuthenticated ? {} : { status: "completed" };
    let query = Project.find(filter).limit(safeLimit).skip(skip).lean();
    if (!isAuthenticated) {
      query = query.select("-cost");
    }
    return query;
  };

  if (isAuthenticated) {
    return fetchList();
  }

  return cache.getOrSet(
    `${PUBLIC_PROJECTS_CACHE_PREFIX}${safePage}:${safeLimit}`,
    180,
    fetchList
  );
}

async function getProjectById(id, { isAuthenticated }) {
  let query = Project.findById(id).lean();
  if (!isAuthenticated) {
    query = query.select("-cost");
  }
  const project = await query;
  if (!project || (!isAuthenticated && project.status !== "completed")) {
    throw errorHandler.create(
      httpResponse.message.projectNotFound,
      httpResponse.status.notfound
    );
  }
  return project;
}

async function createProject(body, files, singleFile) {
  const {
    title,
    description,
    timeToFinish,
    client,
    status,
    category,
    cost,
    timeSpend,
    stack,
    scope,
    industry,
    live,
    github,
  } = body;

  const uploadedGallery = extractFilePaths(files, "images");
  const uploadedCover =
    extractFilePaths(files, "pic")[0] || singleFile?.path || null;

  const images = uploadedCover
    ? [uploadedCover, ...uploadedGallery.filter((url) => url !== uploadedCover)]
    : uploadedGallery;

  if (images.length === 0) {
    throw errorHandler.create(
      "At least one project image is required",
      httpResponse.status.badrequest
    );
  }

  assertValidCost(cost);

  const project = new Project({
    title,
    description,
    timeToFinish,
    client,
    status,
    category,
    cost,
    timeSpend,
    pic: images[0],
    images,
    stack,
    scope,
    industry,
    live,
    github,
  });

  await project.save();
  await cache.invalidatePrefix(PUBLIC_PROJECTS_CACHE_PREFIX);
  return project;
}

async function updateProject(id, body, files, singleFile) {
  const {
    title,
    description,
    timeToFinish,
    client,
    status,
    category,
    cost,
    timeSpend,
    stack,
    scope,
    industry,
    live,
    github,
    imageManifest,
  } = body;

  const project = await Project.findById(id);
  if (!project) {
    throw errorHandler.create(
      httpResponse.message.projectNotFound,
      httpResponse.status.notfound
    );
  }

  const previousImages = resolveProjectImages(project);
  const uploadedGallery = extractFilePaths(files, "images");
  const uploadedCover =
    extractFilePaths(files, "pic")[0] || singleFile?.path || null;

  let removedImages = [];

  if (imageManifest !== undefined) {
    const knownUrls = new Set(previousImages);
    const nextImages = resolveImagesFromManifest(
      imageManifest,
      knownUrls,
      uploadedGallery
    );

    if (nextImages.length === 0) {
      throw errorHandler.create(
        "At least one project image is required",
        httpResponse.status.badrequest
      );
    }

    const nextSet = new Set(nextImages);
    removedImages = previousImages.filter((url) => !nextSet.has(url));
    project.images = nextImages;
    project.pic = nextImages[0];
  } else if (uploadedGallery.length > 0) {
    const nextImages = uploadedCover
      ? [uploadedCover, ...uploadedGallery.filter((url) => url !== uploadedCover)]
      : uploadedGallery;
    const nextSet = new Set(nextImages);
    removedImages = previousImages.filter((url) => !nextSet.has(url));
    project.images = nextImages;
    project.pic = nextImages[0];
  } else if (uploadedCover) {
    if (project.pic && project.pic !== uploadedCover) {
      removedImages = [project.pic];
    }
    project.pic = uploadedCover;
    project.images =
      previousImages.length > 0
        ? [uploadedCover, ...previousImages.slice(1)]
        : [uploadedCover];
  }

  assertValidCost(cost);

  project.title = title ?? project.title;
  project.description = description ?? project.description;
  project.timeToFinish = timeToFinish ?? project.timeToFinish;
  project.client = client ?? project.client;
  project.status = status ?? project.status;
  project.category = category ?? project.category;
  project.cost = cost ?? project.cost;
  project.timeSpend = timeSpend ?? project.timeSpend;
  project.stack = stack ?? project.stack;
  project.scope = scope ?? project.scope;
  project.industry = industry ?? project.industry;
  project.live = live ?? project.live;
  project.github = github ?? project.github;

  await project.save();
  await cache.invalidatePrefix(PUBLIC_PROJECTS_CACHE_PREFIX);

  if (removedImages.length > 0) {
    void deleteCloudinaryAssets(removedImages);
  }

  return project;
}

async function deleteProject(id) {
  const deleted = await Project.findByIdAndDelete(id);
  if (!deleted) {
    throw errorHandler.create(
      httpResponse.message.projectNotFound,
      httpResponse.status.notfound
    );
  }

  await cache.invalidatePrefix(PUBLIC_PROJECTS_CACHE_PREFIX);
  const assets = resolveProjectImages(deleted);
  if (assets.length > 0) {
    void deleteCloudinaryAssets(assets);
  }
  return deleted;
}

module.exports = {
  PUBLIC_PROJECTS_CACHE_PREFIX,
  listProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
};
