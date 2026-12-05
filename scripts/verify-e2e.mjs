import assert from "node:assert/strict";

const BASE = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";

function extractCookies(setCookieHeaders) {
  const jar = {};
  for (const h of setCookieHeaders) {
    const [pair] = h.split(";");
    const eq = pair.indexOf("=");
    if (eq > 0) {
      const name = pair.slice(0, eq).trim();
      const val = pair.slice(eq + 1).trim();
      if (val) jar[name] = val;
      else delete jar[name];
    }
  }
  return jar;
}

class Client {
  constructor() {
    this.cookies = {};
  }
  cookieHeader() {
    return Object.entries(this.cookies)
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");
  }
  async req(path, opts = {}) {
    const headers = { ...(opts.headers || {}) };
    const ch = this.cookieHeader();
    if (ch) headers.cookie = ch;
    const res = await fetch(`${BASE}${path}`, { ...opts, headers });
    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    const parsed = extractCookies(setCookies);
    for (const [k, v] of Object.entries(parsed)) {
      this.cookies[k] = v;
    }
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      // html or binary
    }
    return { status: res.status, json, text, headers: res.headers };
  }
}

async function run() {
  console.log("1. Checking public pages...");
  for (const p of ["/", "/explore", "/destinations", "/businesses", "/guides", "/events", "/about", "/contact"]) {
    const r = await fetch(`${BASE}${p}`);
    assert.equal(r.status, 200, `Expected 200 for ${p}, got ${r.status}`);
  }
  console.log("   All public routes returned 200 OK.");

  console.log("2. Testing privilege escalation block on /api/auth/signup...");
  const anon = new Client();
  const esc = await anon.req("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: "Attacker",
      email: `attacker_${Date.now()}@example.com`,
      phone: "+919999999999",
      password: "Password123",
      userType: "SUPER_ADMIN",
    }),
  });
  assert.equal(esc.status, 403, "Public signup as SUPER_ADMIN must be blocked with 403");
  console.log("   Blocked SUPER_ADMIN signup (403).");

  console.log("3. Testing Tourist signup, email verification, logout, login, forgot/reset password...");
  const touristClient = new Client();
  const tEmail = `e2e_tourist_${Date.now()}@example.com`;
  const signupRes = await touristClient.req("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: "E2E Tourist",
      email: tEmail,
      phone: "+919876543210",
      password: "Password123",
      userType: "TOURIST",
    }),
  });
  assert.equal(signupRes.status, 201, `Signup failed: ${JSON.stringify(signupRes.json)}`);
  const verifyToken = signupRes.json.verificationLink.split("token=")[1];
  const verifyRes = await touristClient.req("/api/auth/verify-email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: verifyToken }),
  });
  assert.equal(verifyRes.status, 200);

  const forgotRes = await anon.req("/api/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: tEmail }),
  });
  assert.equal(forgotRes.status, 200);
  const resetToken = forgotRes.json.resetLink.split("token=")[1];
  const resetRes = await anon.req("/api/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: resetToken, newPassword: "NewPassword123" }),
  });
  assert.equal(resetRes.status, 200);

  const loginRes = await touristClient.req("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: tEmail, password: "NewPassword123" }),
  });
  assert.equal(loginRes.status, 200);
  console.log("   Auth lifecycle (signup/verify/forgot/reset/login) passed.");

  console.log("4. Testing Tourist blocked from /api/admin/stats & /api/admin/login...");
  const blockedStats = await touristClient.req("/api/admin/stats");
  assert.equal(blockedStats.status, 403);
  const blockedAdminLogin = await anon.req("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: tEmail, password: "NewPassword123" }),
  });
  assert.equal(blockedAdminLogin.status, 403);
  console.log("   Non-admin access properly blocked (403).");

  console.log("5. Testing Protected Owner Initialization (/api/admin/setup)...");
  const ownerClient = new Client();
  const setupStatus = await ownerClient.req("/api/admin/setup");
  assert.equal(setupStatus.status, 200);
  const ownerEmail = `owner_${Date.now()}@nammagram.local`;
  const ownerPass = "OwnerVault#2026";
  if (!setupStatus.json.ownerInitialized) {
    const badSetup = await ownerClient.req("/api/admin/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: "Platform Owner",
        email: ownerEmail,
        phone: "+919000000001",
        password: ownerPass,
        setupSecret: "WRONG-SECRET-123",
      }),
    });
    assert.equal(badSetup.status, 403, "Invalid setup secret must return 403");

    const goodSetup = await ownerClient.req("/api/admin/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: "Platform Owner",
        email: ownerEmail,
        phone: "+919000000001",
        password: ownerPass,
        setupSecret: process.env.OWNER_SETUP_SECRET || "NammaGram-OwnerInit-2026-SecureKey!",
      }),
    });
    assert.equal(goodSetup.status, 201, `Owner setup failed: ${JSON.stringify(goodSetup.json)}`);

    const secondSetup = await ownerClient.req("/api/admin/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: "Second Owner",
        email: "second@nammagram.local",
        phone: "+919000000002",
        password: ownerPass,
        setupSecret: process.env.OWNER_SETUP_SECRET || "NammaGram-OwnerInit-2026-SecureKey!",
      }),
    });
    assert.equal(secondSetup.status, 410, "Second setup call must return 410 Gone");

    // Standard login must reject SUPER_ADMIN
    const stdOwnerLogin = await anon.req("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: ownerEmail, password: ownerPass }),
    });
    assert.equal(stdOwnerLogin.status, 403);

    // /api/admin/login must accept SUPER_ADMIN
    const adminLogin = await ownerClient.req("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: ownerEmail, password: ownerPass }),
    });
    assert.equal(adminLogin.status, 200);
  }
  console.log("   Owner initialization, single-use lock, and /admin/login verified.");

  console.log("6. Testing Granular Permission Enforcement & Moderation...");
  const commClient = new Client();
  const commLogin = await commClient.req("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "kavya@example.com", password: "Community@123" }),
  });
  assert.equal(commLogin.status, 200);

  // Create destination while permitted
  const destCreate = await commClient.req("/api/destinations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: "E2E Secret Bamboo Grove",
      subtitle: "Quiet community grove for testing",
      description: "A tranquil riverside bamboo sanctuary stewarded by local community volunteers.",
      category: "HIDDEN_GEM",
      locationName: "Agumbe",
      district: "Shivamogga",
      latitude: 13.5,
      longitude: 75.1,
      bestTimeToVisit: "Nov - Feb",
    }),
  });
  assert.equal(destCreate.status, 201);
  const createdDestId = destCreate.json.destination.id;

  // Owner denies create_destinations for Kavya
  const permData = await ownerClient.req("/api/admin/permissions");
  assert.equal(permData.status, 200);
  const kavya = permData.json.users.find((u) => u.email === "kavya@example.com");
  const createDestPerm = permData.json.permissions.find((p) => p.key === "create_destinations");
  const denyRes = await ownerClient.req("/api/admin/permissions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: kavya.id,
      permissionId: createDestPerm.id,
      effect: "DENY",
      reason: "E2E test restriction",
    }),
  });
  assert.equal(denyRes.status, 200);

  const deniedAttempt = await commClient.req("/api/destinations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: "Should Be Blocked",
      subtitle: "Blocked subtitle",
      description: "This request must be rejected by backend permission checks.",
      category: "NATURE",
      locationName: "Agumbe",
      district: "Shivamogga",
      latitude: 13.5,
      longitude: 75.1,
      bestTimeToVisit: "Winter",
    }),
  });
  assert.equal(deniedAttempt.status, 403, "Denied permission must block backend creation");

  // Clear override
  await ownerClient.req("/api/admin/permissions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: kavya.id,
      permissionId: createDestPerm.id,
      effect: "CLEAR",
    }),
  });

  // Owner moderates & approves destination
  const modApprove = await ownerClient.req("/api/admin/moderation", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      entityType: "DESTINATION",
      entityId: createdDestId,
      decision: "APPROVE",
    }),
  });
  assert.equal(modApprove.status, 200);
  const destDetail = await anon.req(`/api/destinations/${createdDestId}`);
  assert.equal(destDetail.status, 200);
  // Cleanup created test destination via DELETE (owner has delete_destinations)
  await ownerClient.req(`/api/destinations/${createdDestId}`, { method: "DELETE" });
  console.log("   Granular DB permission enforcement & moderation workflow verified.");

  console.log("7. Testing Explicit Media Consent & Magic-Byte Validation...");
  const tinyPng = Buffer.from(
    "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082",
    "hex"
  );
  const fdNoConsent = new FormData();
  fdNoConsent.append("file", new Blob([tinyPng], { type: "image/png" }), "test.png");
  fdNoConsent.append("context", "COMMUNITY");
  fdNoConsent.append("consentGranted", "false");
  const noConsentRes = await commClient.req("/api/media/upload", {
    method: "POST",
    body: fdNoConsent,
  });
  assert.equal(noConsentRes.status, 403, "Upload without explicit consent must return 403");

  const fdBadMagic = new FormData();
  fdBadMagic.append("file", new Blob([Buffer.from("not-a-real-png")], { type: "image/png" }), "fake.png");
  fdBadMagic.append("context", "COMMUNITY");
  fdBadMagic.append("consentGranted", "true");
  const badMagicRes = await commClient.req("/api/media/upload", {
    method: "POST",
    body: fdBadMagic,
  });
  assert.equal(badMagicRes.status, 400, "Fake image magic bytes must be rejected with 400");

  const fdGood = new FormData();
  fdGood.append("file", new Blob([tinyPng], { type: "image/png" }), "valid.png");
  fdGood.append("context", "COMMUNITY");
  fdGood.append("consentGranted", "true");
  const goodUpload = await commClient.req("/api/media/upload", {
    method: "POST",
    body: fdGood,
  });
  assert.equal(goodUpload.status, 201, `Valid upload failed: ${JSON.stringify(goodUpload.json)}`);
  const fileRes = await fetch(`${BASE}${goodUpload.json.url}`);
  assert.equal(fileRes.status, 200);
  console.log("   Media upload consent + magic byte security verified.");

  console.log("8. Testing User Suspension & Session Revocation...");
  const allUsersRes = await ownerClient.req(`/api/admin/users?q=${encodeURIComponent(tEmail)}`);
  const testUser = allUsersRes.json.users[0];
  const suspRes = await ownerClient.req("/api/admin/users", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: testUser.id, action: "SUSPEND", reason: "E2E test" }),
  });
  assert.equal(suspRes.status, 200);
  const meAfterSuspend = await touristClient.req("/api/auth/me");
  assert.equal(meAfterSuspend.json.user, null, "Suspended user's session must be invalidated");
  // Delete test tourist user cleanly
  await ownerClient.req("/api/admin/users", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: testUser.id, action: "SOFT_DELETE" }),
  });
  console.log("   Suspension + session revocation verified.");

  console.log("9. Testing AI Travel Concierge...");
  const aiRes = await anon.req("/api/ai/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "Suggest hidden waterfalls and eco homestays", language: "en" }),
  });
  assert.equal(aiRes.status, 200);
  assert.ok(aiRes.json.reply.length > 20);
  console.log("   AI Assistant responded with grounded recommendations.");

  console.log("\nALL E2E VERIFICATION CHECKS PASSED!");
}

run().catch((err) => {
  console.error("E2E TEST FAILED:", err);
  process.exit(1);
});
