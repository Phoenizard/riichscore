import { test } from "node:test";
import assert from "node:assert/strict";
import { ADMIN_EMAIL, createAdminSession, passwordConfigured, passwordMatches, safeReturnPath, sessionCookie, verifyAdminSession } from "./admin-session.ts";
const password = "test-only-example-password";

test("password configuration fails closed and comparison requires an exact match", async () => {
  assert.equal(passwordConfigured(undefined), false);
  assert.equal(passwordConfigured("short"), false);
  assert.equal(await passwordMatches(password, undefined), false);
  assert.equal(await passwordMatches(password, password), true);
  assert.equal(await passwordMatches("incorrect", password), false);
});
test("a signed administrator session identifies the organizer", async () => {
  assert.deepEqual(await verifyAdminSession(await createAdminSession(password), password), { email: ADMIN_EMAIL });
});
test("tampered and malformed session cookies are rejected", async () => {
  const token = await createAdminSession(password);
  const parts = token.split(".");
  parts[0] = Buffer.from(JSON.stringify({ email: "attacker@example.com", exp: 9999999999 })).toString("base64url");
  assert.equal(await verifyAdminSession(parts.join("."), password), null);
  assert.equal(await verifyAdminSession("invalid", password), null);
  assert.equal(await verifyAdminSession(null, password), null);
});
test("session expiry and password rotation invalidate old sessions", async () => {
  const now = Date.now();
  const token = await createAdminSession(password, now);
  assert.equal(await verifyAdminSession(token, password, now + 12 * 60 * 60 * 1000), null);
  assert.equal(await verifyAdminSession(token, "different-example-password"), null);
});
test("login redirects remain on the application", () => {
  assert.equal(safeReturnPath("/availability/admin?view=all"), "/availability/admin?view=all");
  for (const path of ["https://attacker.example", "//attacker.example", "/\\attacker.example", "/login", "/api/auth/login", null]) assert.equal(safeReturnPath(path), "/availability/admin");
});
test("session cookies are scoped to HTTPS and unavailable to client scripts", () => {
  const cookie = sessionCookie("example");
  for (const value of ["__Host-", "Path=/", "HttpOnly", "Secure", "SameSite=Lax", "Max-Age=43200"]) assert.ok(cookie.includes(value));
  assert.ok(sessionCookie("", true).includes("Max-Age=0"));
});
