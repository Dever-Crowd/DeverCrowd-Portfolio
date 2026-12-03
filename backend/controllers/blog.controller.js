const express = require("express");
const Blog = require("../models/blog.schema.js");
const httpResponse = require("../utils/httpResponse.js");
const asyncwrapper = require("../middlewares/asyncWrapper.js");
const errorHandler = require("../utils/errorHandler.js");
const Log = require("../models/log.schema");
const generateUniqueSlug = require("../utils/generateSlug.js");
const sortBlogs = require("../utils/SortingBlogs.js");
const cache = require("../utils/cache");
const { deleteCloudinaryAssets } = require("../utils/cloudinaryMedia");
const { PRIVILEGED_ROLES } = require("../utils/rolePermissions");

const PUBLIC_BLOGS_CACHE_PREFIX = "cache:blogs:public:";

const getAllBlogs = asyncwrapper(async (req, res, next) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 6, 1), 50);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const skip = limit * (page - 1);

  const isAuthenticated = Boolean(req.user);

  const fetchBlogs = async () => {
    const query = isAuthenticated ? {} : { status: "published" };
    const blogs = await Blog.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip)
      .lean();
    return sortBlogs(blogs) || [];
  };

  const sortedBlogs = isAuthenticated
    ? await fetchBlogs()
    : await cache.getOrSet(
        `${PUBLIC_BLOGS_CACHE_PREFIX}${page}:${limit}`,
        180,
        fetchBlogs
      );

  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.getBlogs,
    data: { blogs: sortedBlogs },
  });
});

const getSingleBlog = asyncwrapper(async (req, res, next) => {
  const slug = req.params.slug;
  const isAuthenticated = Boolean(req.user);

  const blog = await Blog.findOne({ slug });
  if (!blog) {
    return next(
      errorHandler.create(
        httpResponse.message.blogNotFound,
        httpResponse.status.notfound
      )
    );
  }
  if (!isAuthenticated && blog.status !== "published") {
    return next(
      errorHandler.create(
        httpResponse.message.blogNotFound,
        httpResponse.status.notfound
      )
    );
  }
  if (
    (!isAuthenticated || req.user.id !== blog.writer_id.toString()) &&
    blog.status === "published"
  ) {
    blog.views = (blog.views || 0) + 1;
  }

  await blog.save();
  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.getBlogs,
    data: { blog },
  });
});

const createBlog = asyncwrapper(async (req, res, next) => {
  const { title, subtitle, category, status, slug, body, tags } = req.body;

  if (!title || !body) {
    return next(
      errorHandler.create(
        "Title and body are required",
        httpResponse.status.badrequest
      )
    );
  }

  const blog = new Blog({
    featured_image: req.file ? req.file.path : null,
    title,
    subtitle,
    category,
    body,
    slug: await generateUniqueSlug(slug || title),
    writer_name: req.user.username,
    writer_id: req.user.id,
    writer_pic: req.user.pic,
    status:
      status && ["draft", "published"].includes(status) ? status : "draft",
    tags: Array.isArray(tags) ? tags : tags ? [tags] : [],
  });

  await blog.save();

  const log = new Log({
    user_id: req.user.id,
    log_for: "Blog",
    description: `${blog.title} Created By ${req.user.username}`
  });
  await log.save();
  await cache.invalidatePrefix(PUBLIC_BLOGS_CACHE_PREFIX);
  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.createBlog,
    data: { blog },
  });
});

const modifyBlog = asyncwrapper(async (req, res, next) => {
  const slug = req.params.slug;
  const { title, subtitle, category, tags, body, status } = req.body;

  let blog = await Blog.findOne({ slug });

  if (!blog) {
    return next(
      errorHandler.create(
        httpResponse.message.blogNotFound,
        httpResponse.status.notfound
      )
    );
  }

  if (
    blog.writer_id.toString() !== String(req.user.id) &&
    !PRIVILEGED_ROLES.includes(req.user.role)
  ) {
    return next(
      errorHandler.create(
        httpResponse.message.unauthorized,
        httpResponse.status.unauthorized
      )
    );
  }

  const previousImage = blog.featured_image;
  const updates = {
    status,
    subtitle,
    category,
    featured_image: req.file ? req.file.path : blog.featured_image,
    tags,
    body,
  };

  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      blog[key] = value;
    }
  }
  if (title && title !== blog.title) {
    blog.title = title;
    blog.slug = await generateUniqueSlug(title);
  }
  await blog.save();

  if (req.file && previousImage && previousImage !== req.file.path) {
    void deleteCloudinaryAssets(previousImage);
  }

  const log = new Log({
    user_id: req.user.id,
    log_for: "Blog",
    description: `${blog.title} Updated By ${req.user.username}`
  });
  await log.save();
  await cache.invalidatePrefix(PUBLIC_BLOGS_CACHE_PREFIX);

  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.blogModified,
    data: { blog },
  });
});

const deleteBlog = asyncwrapper(async (req, res, next) => {
  const slug = req.params.slug;

  let blog = await Blog.findOne({ slug });

  if (!blog) {
    return next(
      errorHandler.create(
        httpResponse.message.blogNotFound,
        httpResponse.status.notfound
      )
    );
  }

  if (
    blog.writer_id.toString() !== String(req.user.id) &&
    !PRIVILEGED_ROLES.includes(req.user.role)
  ) {
    return next(
      errorHandler.create(
        httpResponse.message.unauthorized,
        httpResponse.status.unauthorized
      )
    );
  }

  const removedImage = blog.featured_image;
  await blog.deleteOne();
  if (removedImage) {
    void deleteCloudinaryAssets(removedImage);
  }
  const log = new Log({
    user_id: req.user.id,
    log_for: "Blog",
    description: `${blog.title} Deleted By ${req.user.username}`
  });
  await log.save();
  await cache.invalidatePrefix(PUBLIC_BLOGS_CACHE_PREFIX);

  res.sendStatus(httpResponse.status.noContent);
});

const addLike = asyncwrapper(async (req, res, next) => {
  const slug = req.params.slug;
  const ip = req.ip;
  const userAgent = req.headers["user-agent"] || "unknown";
  const blog = await Blog.findOne({ slug });

  if (!blog) {
    return next(
      errorHandler.create(
        httpResponse.message.blogNotFound,
        httpResponse.status.notfound
      )
    );
  }

  if (blog.status !== "published") {
    return next(
      errorHandler.create(
        httpResponse.message.blogNotPublished,
        httpResponse.status.badrequest
      )
    );
  }

  const alreadyLiked = blog.likes.some(
    (like) => like.ip === ip && like.userAgent === userAgent
  );

  if (alreadyLiked) {
    blog.likes = blog.likes.filter(
      (like) => !(like.ip === ip && like.userAgent === userAgent)
    );
    await blog.save();
    res.json({
      status: httpResponse.status.ok,
      message: httpResponse.message.likeRemoved,
      data: { totalLikes: blog.likes.length, liked: false },
    });
    return;
  }

  blog.likes.push({ ip, userAgent });
  await blog.save();

  res.json({
    status: httpResponse.status.ok,
    message: httpResponse.message.likeAdded,
    data: { totalLikes: blog.likes.length, liked: true },
  });
});


module.exports = {
  getAllBlogs,
  getSingleBlog,
  createBlog,
  modifyBlog,
  deleteBlog,
  addLike,
};
