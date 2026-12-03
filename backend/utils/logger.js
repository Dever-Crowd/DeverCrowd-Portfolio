const isProd = process.env.NODE_ENV === "production";

function formatLog(level, message, meta) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    msg: message,
    ...(meta && Object.keys(meta).length > 0 ? { meta } : {}),
  };
  return isProd
    ? JSON.stringify(entry)
    : `[${entry.ts}] ${level.toUpperCase()}: ${message}${meta ? " " + JSON.stringify(meta) : ""}`;
}

const logger = {
  info(message, meta) {
    console.log(formatLog("info", message, meta));
  },
  warn(message, meta) {
    console.warn(formatLog("warn", message, meta));
  },
  error(message, meta) {
    console.error(formatLog("error", message, meta));
  },
};

module.exports = logger;
