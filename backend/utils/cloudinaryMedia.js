const cloudinary = require("../config/cloudinary");
const logger = require("./logger");

function extractCloudinaryPublicId(url) {
  if (typeof url !== "string" || !url.includes("res.cloudinary.com")) {
    return null;
  }
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-zA-Z0-9]+)?(?:\?.*)?$/);
  return match ? match[1] : null;
}

async function deleteCloudinaryAssets(urls) {
  const list = Array.isArray(urls) ? urls : [urls];
  const publicIds = Array.from(
    new Set(list.map(extractCloudinaryPublicId).filter(Boolean))
  );
  if (publicIds.length === 0) return;

  await Promise.allSettled(
    publicIds.map((publicId) =>
      cloudinary.uploader.destroy(publicId).catch((err) => {
        logger.warn("Failed to remove Cloudinary asset", {
          publicId,
          error: err?.message || String(err),
        });
      })
    )
  );
}

module.exports = {
  extractCloudinaryPublicId,
  deleteCloudinaryAssets,
};
