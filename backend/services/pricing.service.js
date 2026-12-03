const Pricing = require("../models/pricing.schema");
const Log = require("../models/log.schema");
const httpResponse = require("../utils/httpResponse");
const errorHandler = require("../utils/errorHandler");
const cache = require("../utils/cache");

const PUBLIC_PRICING_CACHE_KEY = "cache:pricing:public";

function pickPlanFields(body) {
  const {
    serviceType,
    billingCycle,
    title,
    slug,
    description,
    originalPrice,
    discountPercent,
    currency,
    features,
    highlighted,
    sortOrder,
    isActive,
  } = body;

  return {
    ...(title !== undefined && { title: String(title).trim() }),
    ...(slug !== undefined && {
      slug: String(slug).toLowerCase().trim().replace(/\s+/g, "-"),
    }),
    ...(description !== undefined && {
      description: String(description).trim(),
    }),
    ...(originalPrice !== undefined && {
      originalPrice: Number(originalPrice),
    }),
    ...(currency !== undefined && {
      currency: String(currency).trim() || "USD",
    }),
    ...(Array.isArray(features) && {
      features: features.map((f) => String(f).trim()).filter(Boolean),
    }),
    ...(highlighted !== undefined && { highlighted: Boolean(highlighted) }),
    ...(sortOrder !== undefined && { sortOrder: Number(sortOrder) || 0 }),
    ...(isActive !== undefined && { isActive: Boolean(isActive) }),
    ...(billingCycle !== undefined && {
      billingCycle: ["monthly", "yearly", "one-time"].includes(billingCycle)
        ? billingCycle
        : "monthly",
    }),
    ...(serviceType !== undefined && {
      serviceType: ["web", "mobile", "web+mobile", "shopify"].includes(serviceType)
        ? serviceType
        : "web",
    }),
    ...(discountPercent !== undefined && {
      discountPercent: Number(discountPercent),
    }),
  };
}

function assertValidPricingNumbers(fields) {
  if (
    fields.originalPrice !== undefined &&
    (Number.isNaN(fields.originalPrice) || fields.originalPrice < 0)
  ) {
    throw errorHandler.create(
      "Price must be a non-negative number",
      httpResponse.status.badrequest
    );
  }
  if (
    fields.discountPercent !== undefined &&
    (Number.isNaN(fields.discountPercent) ||
      fields.discountPercent < 0 ||
      fields.discountPercent > 100)
  ) {
    throw errorHandler.create(
      "Discount percent must be between 0 and 100",
      httpResponse.status.badrequest
    );
  }
}

async function listPublicPlans() {
  return cache.getOrSet(PUBLIC_PRICING_CACHE_KEY, 300, () =>
    Pricing.find({ isActive: true })
      .sort({ sortOrder: 1, originalPrice: 1 })
      .lean()
  );
}

async function listAllPlans() {
  return Pricing.find().sort({ sortOrder: 1, createdAt: -1 }).lean();
}

async function createPlan(body, actor) {
  const fields = pickPlanFields(body);
  assertValidPricingNumbers(fields);

  if (
    !fields.title ||
    !fields.slug ||
    fields.originalPrice === undefined ||
    Number.isNaN(fields.originalPrice)
  ) {
    throw errorHandler.create(
      "Title, slug, and valid price are required",
      httpResponse.status.badrequest
    );
  }

  const exists = await Pricing.findOne({ slug: fields.slug });
  if (exists) {
    throw errorHandler.create(
      "Slug already exists",
      httpResponse.status.conflict
    );
  }

  const discount = fields.discountPercent || 0;
  fields.realPrice = Math.round(
    fields.originalPrice - (fields.originalPrice * discount) / 100
  );

  const plan = new Pricing(fields);
  await plan.save();

  await new Log({
    user_id: actor.id,
    log_for: "Plan",
    description: `${plan.title} Created By ${actor.username}`,
  }).save();

  await cache.delKeys(PUBLIC_PRICING_CACHE_KEY);
  return plan;
}

async function updatePlan(id, body, actor) {
  const fields = pickPlanFields(body);
  const existingPlan = await Pricing.findById(id);
  if (!existingPlan) {
    throw errorHandler.create(
      "Plan not found",
      httpResponse.status.notfound
    );
  }

  assertValidPricingNumbers(fields);

  if (fields.slug) {
    const conflict = await Pricing.findOne({
      slug: fields.slug,
      _id: { $ne: id },
    });
    if (conflict) {
      throw errorHandler.create(
        "Slug already used by another plan",
        httpResponse.status.conflict
      );
    }
  }

  const effectiveOriginalPrice =
    fields.originalPrice !== undefined
      ? fields.originalPrice
      : existingPlan.originalPrice;
  const effectiveDiscount =
    fields.discountPercent !== undefined
      ? fields.discountPercent
      : existingPlan.discountPercent || 0;

  fields.realPrice = Math.round(
    effectiveOriginalPrice - (effectiveOriginalPrice * effectiveDiscount) / 100
  );

  const plan = await Pricing.findByIdAndUpdate(id, fields, {
    new: true,
    runValidators: true,
  });

  await new Log({
    user_id: actor.id,
    log_for: "Plan",
    description: `${plan.title} Updated By ${actor.username}`,
  }).save();

  await cache.delKeys(PUBLIC_PRICING_CACHE_KEY);
  return plan;
}

async function deletePlan(id) {
  const plan = await Pricing.findByIdAndDelete(id);
  if (!plan) {
    throw errorHandler.create(
      "Plan not found",
      httpResponse.status.notfound
    );
  }
  await cache.delKeys(PUBLIC_PRICING_CACHE_KEY);
  return plan;
}

module.exports = {
  PUBLIC_PRICING_CACHE_KEY,
  listPublicPlans,
  listAllPlans,
  createPlan,
  updatePlan,
  deletePlan,
};
