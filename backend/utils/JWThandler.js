const jwt = require("jsonwebtoken");
const redis = require("../config/redis");

const generateJWT = async (payload) => {
  const token = await jwt.sign(payload, process.env.JWT_SECRET_KEY, {
    expiresIn: "30d",
  });
  return token;
}; 

const blacklistJWT = async (token) => {
  if (!token) return;
  try {
    const decoded = jwt.decode(token);
    const nowSec = Math.floor(Date.now() / 1000);
    const remainingSec =
      decoded && typeof decoded.exp === "number" ? decoded.exp - nowSec : 0;
    const expiresIn = remainingSec > 0 ? remainingSec : 60 * 60;
    await redis.set(`blacklist:${token}`, "1", {
      EX: expiresIn,
    });
  } catch {}
};
module.exports = {
  generateJWT,
  blacklistJWT,
};
