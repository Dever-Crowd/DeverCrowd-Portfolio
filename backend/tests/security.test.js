const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { securityHeaders } = require("../middlewares/security");

describe("securityHeaders middleware", () => {
  it("sets hardening HTTP headers on responses", () => {
    const headers = {};
    const res = {
      setHeader(key, value) {
        headers[key] = value;
      },
    };
    let nextCalled = false;
    securityHeaders({}, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(headers["X-Content-Type-Options"], "nosniff");
    assert.equal(headers["X-Frame-Options"], "DENY");
    assert.equal(headers["Referrer-Policy"], "strict-origin-when-cross-origin");
    assert.equal(headers["X-DNS-Prefetch-Control"], "off");
  });
});
