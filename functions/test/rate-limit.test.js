const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createRateLimiter, extractClientIp } = require("../rate-limit");
const { createGetProjectsHandler } = require("../get-projects");
const { createAddProjectHandler } = require("../add-project");

function makeReq({ method = "GET", headers = {}, ip, query = {}, body } = {}) {
  const normalized = {};
  for (const [key, value] of Object.entries(headers)) {
    normalized[key.toLowerCase()] = value;
  }
  return {
    method,
    query,
    body,
    ip,
    headers: normalized,
    get(name) {
      return normalized[name.toLowerCase()];
    },
  };
}

function makeRes() {
  return {
    statusCode: 200,
    headers: {},
    set(name, value) {
      this.headers[name.toLowerCase()] = value;
      return this;
    },
    vary(name) {
      this.set("vary", name);
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = JSON.parse(JSON.stringify(body));
      return this;
    },
    send(body) {
      this.body = body;
      return this;
    },
  };
}

const silentLogger = { info() {}, warn() {}, error() {} };

test("extractClientIp uses first x-forwarded-for entry, then req.ip, then socket", () => {
  assert.equal(
    extractClientIp(makeReq({ headers: { "x-forwarded-for": " 203.0.113.5 , 10.0.0.1 " }, ip: "127.0.0.1" })),
    "203.0.113.5"
  );
  assert.equal(extractClientIp(makeReq({ ip: "198.51.100.7" })), "198.51.100.7");
  assert.equal(extractClientIp({ socket: { remoteAddress: "192.0.2.9" } }), "192.0.2.9");
  assert.equal(extractClientIp({}), "unknown");
});

test("createRateLimiter enforces fixed window, isolates IPs, prunes expired and caps size", () => {
  let clock = 1_000;
  const limiter = createRateLimiter({ windowMs: 10_000, max: 2, maxEntries: 3, now: () => clock });

  const ipA = makeReq({ headers: { "x-forwarded-for": "198.51.100.1" } });
  const ipB = makeReq({ headers: { "x-forwarded-for": "198.51.100.2" } });

  assert.equal(limiter.check(ipA).allowed, true);
  clock += 2_500;
  assert.equal(limiter.check(ipA).allowed, true);
  const blocked = limiter.check(ipA);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSeconds, 8);

  assert.equal(limiter.check(ipB).allowed, true);

  // Cap at maxEntries (3): inserting 3rd and 4th distinct IPs evicts oldest.
  assert.equal(limiter.check(makeReq({ ip: "198.51.100.3" })).allowed, true);
  assert.equal(limiter.size(), 3);
  assert.equal(limiter.check(makeReq({ ip: "198.51.100.4" })).allowed, true);
  assert.equal(limiter.size(), 3);

  // Advance past window: expired entries are pruned and ipA is allowed again.
  clock += 10_000;
  assert.equal(limiter.check(ipA).allowed, true);
  assert.equal(limiter.size(), 1);
});

test("getProjects returns 429 with Retry-After and ignores OPTIONS preflight", async () => {
  let clock = 5_000;
  let dbReads = 0;
  const db = {
    collection() {
      return {
        async get() {
          dbReads += 1;
          return { size: 0, docs: [] };
        },
      };
    },
  };
  const handler = createGetProjectsHandler({
    getDb: () => db,
    logger: silentLogger,
    rateLimiter: createRateLimiter({ windowMs: 60_000, max: 2, now: () => clock }),
  });

  const originHeaders = {
    origin: "https://tecnofuision-it.web.app",
    "x-forwarded-for": "203.0.113.20",
  };

  // OPTIONS preflight must not consume quota.
  for (let i = 0; i < 3; i += 1) {
    const optRes = makeRes();
    await handler(makeReq({ method: "OPTIONS", headers: originHeaders }), optRes);
    assert.equal(optRes.statusCode, 204);
  }

  for (let i = 0; i < 2; i += 1) {
    const res = makeRes();
    await handler(makeReq({ method: "GET", headers: originHeaders }), res);
    assert.equal(res.statusCode, 200);
  }
  assert.equal(dbReads, 2);

  clock += 15_000;
  const limited = makeRes();
  await handler(makeReq({ method: "GET", headers: originHeaders }), limited);
  assert.equal(limited.statusCode, 429);
  assert.deepEqual(limited.body, { success: false, error: "Too many requests." });
  assert.equal(limited.headers["retry-after"], "45");
  assert.equal(dbReads, 2);

  clock += 45_000;
  const recovered = makeRes();
  await handler(makeReq({ method: "GET", headers: originHeaders }), recovered);
  assert.equal(recovered.statusCode, 200);
  assert.equal(dbReads, 3);
});

test("addProject enforces rate limit before API key validation and ignores OPTIONS", async () => {
  let clock = 10_000;
  let apiKeyChecks = 0;
  const handler = createAddProjectHandler({
    getDb: () => { throw new Error("should not reach db"); },
    getStorage: () => null,
    logger: silentLogger,
    getApiKey: () => {
      apiKeyChecks += 1;
      return "secret";
    },
    rateLimiter: createRateLimiter({ windowMs: 60_000, max: 2, now: () => clock }),
  });

  const headers = { "x-forwarded-for": "203.0.113.99" };

  for (let i = 0; i < 3; i += 1) {
    const optRes = makeRes();
    await handler(makeReq({ method: "OPTIONS", headers }), optRes);
    assert.equal(optRes.statusCode, 204);
  }
  assert.equal(apiKeyChecks, 0);

  // First 2 requests with wrong key return 401 and consume quota.
  for (let i = 0; i < 2; i += 1) {
    const res = makeRes();
    await handler(makeReq({ method: "POST", headers, body: {} }), res);
    assert.equal(res.statusCode, 401);
  }
  assert.equal(apiKeyChecks, 2);

  // 3rd request must be rejected with 429 before checking API key.
  clock += 20_000;
  const limited = makeRes();
  await handler(makeReq({ method: "POST", headers, body: {} }), limited);
  assert.equal(limited.statusCode, 429);
  assert.deepEqual(limited.body, { success: false, error: "Too many requests." });
  assert.equal(limited.headers["retry-after"], "40");
  assert.equal(apiKeyChecks, 2);

  // After window expires, API key validation runs again.
  clock += 40_000;
  const afterWindow = makeRes();
  await handler(makeReq({ method: "POST", headers, body: {} }), afterWindow);
  assert.equal(afterWindow.statusCode, 401);
  assert.equal(apiKeyChecks, 3);
});
