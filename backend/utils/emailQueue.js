const logger = require("./logger");

/**
 * Enqueues a non-blocking email task with exponential backoff retries
 * so HTTP request latency is decoupled from external SMTP availability.
 */
function enqueueEmailJob(name, taskFn, { maxRetries = 2, baseDelayMs = 1500 } = {}) {
  const runAttempt = async (attempt) => {
    try {
      await taskFn();
    } catch (err) {
      if (attempt < maxRetries) {
        const delay = baseDelayMs * Math.pow(2, attempt);
        setTimeout(() => runAttempt(attempt + 1), delay);
        return;
      }
      logger.error("Background email job failed", {
        job: name,
        attempts: attempt + 1,
        error: err?.message || String(err),
      });
    }
  };

  setImmediate(() => runAttempt(0));
}

module.exports = { enqueueEmailJob };
