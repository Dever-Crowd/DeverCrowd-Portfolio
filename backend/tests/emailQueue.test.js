const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { enqueueEmailJob } = require("../utils/emailQueue");

describe("enqueueEmailJob", () => {
  it("retries transient failures and completes without blocking caller", async () => {
    let attempts = 0;
    await new Promise((resolve) => {
      enqueueEmailJob(
        "test-retry",
        async () => {
          attempts += 1;
          if (attempts < 2) {
            throw new Error("Temporary SMTP timeout");
          }
          resolve();
        },
        { maxRetries: 2, baseDelayMs: 10 }
      );
    });

    assert.equal(attempts, 2);
  });
});
