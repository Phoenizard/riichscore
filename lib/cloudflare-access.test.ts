import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyAccessToken } from "./cloudflare-access.ts";

const team = "riichscore-test.cloudflareaccess.com";
const audience = "riichscore-test-audience";
const keys = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const jwk = { ...await crypto.subtle.exportKey("jwk", keys.publicKey), kid: "test-key" };
const fetchKeys = (async () => Response.json({ keys: [jwk] })) as typeof fetch;
const base = { sub: "organizer", email: "organizer@example.com", iss: `https://${team}`, aud: [audience], exp: Math.floor(Date.now() / 1000) + 3600 };
const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
async function sign(claims: object, alg = "RS256") {
  const body = `${encode({ alg, kid: "test-key" })}.${encode(claims)}`;
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", keys.privateKey, new TextEncoder().encode(body));
  return `${body}.${Buffer.from(signature).toString("base64url")}`;
}

test("accepts a correctly signed Access identity", async () => {
  assert.deepEqual(await verifyAccessToken(await sign(base), team, audience, fetchKeys), { sub: base.sub, email: base.email });
});
test("rejects missing tokens and incomplete configuration", async () => {
  assert.equal(await verifyAccessToken(null, team, audience, fetchKeys), null);
  assert.equal(await verifyAccessToken(await sign(base), undefined, audience, fetchKeys), null);
  assert.equal(await verifyAccessToken(await sign(base), team, undefined, fetchKeys), null);
});
test("rejects another application's audience", async () => {
  assert.equal(await verifyAccessToken(await sign({ ...base, aud: ["other-app"] }), team, audience, fetchKeys), null);
});
test("rejects expired and not-yet-valid tokens", async () => {
  assert.equal(await verifyAccessToken(await sign({ ...base, exp: 1 }), team, audience, fetchKeys), null);
  assert.equal(await verifyAccessToken(await sign({ ...base, nbf: base.exp + 100 }), team, audience, fetchKeys), null);
});
test("rejects another issuer and untrusted certificate locations", async () => {
  assert.equal(await verifyAccessToken(await sign({ ...base, iss: "https://attacker.example" }), team, audience, fetchKeys), null);
  assert.equal(await verifyAccessToken(await sign(base), "attacker.example", audience, fetchKeys), null);
});
test("rejects algorithm substitution and signature tampering", async () => {
  assert.equal(await verifyAccessToken(await sign(base, "none"), team, audience, fetchKeys), null);
  const token = await sign(base);
  const parts = token.split(".");
  parts[1] = encode({ ...base, email: "attacker@example.com" });
  assert.equal(await verifyAccessToken(parts.join("."), team, audience, fetchKeys), null);
});
