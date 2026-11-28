export const ADMIN_COOKIE = "__Host-riichscore_admin";
export const ADMIN_EMAIL = "phzdjxy@sas.upenn.edu";
const SESSION_SECONDS = 12 * 60 * 60;
const encoder = new TextEncoder();

function encode(value: Uint8Array): string {
  return btoa(String.fromCharCode(...value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decode(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
}
async function signingKey(password: string) {
  return crypto.subtle.importKey("raw", encoder.encode(`riichscore:admin-session:v1:${password}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
export function passwordConfigured(password: string | undefined): password is string {
  return typeof password === "string" && password.length >= 12;
}
export async function passwordMatches(input: string, password: string | undefined): Promise<boolean> {
  if (!passwordConfigured(password) || input.length > 1024) return false;
  const [actual, expected] = await Promise.all([input, password].map(value => crypto.subtle.digest("SHA-256", encoder.encode(value))));
  const a = new Uint8Array(actual), b = new Uint8Array(expected);
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}
export function safeReturnPath(value: string | null): string {
  if (!value?.startsWith("/") || value.startsWith("//")) return "/availability/admin";
  const url = new URL(value, "https://app.local");
  if (url.origin !== "https://app.local" || url.pathname === "/login" || url.pathname.startsWith("/api/auth/")) return "/availability/admin";
  return `${url.pathname}${url.search}${url.hash}`;
}
export async function createAdminSession(password: string, now = Date.now()): Promise<string> {
  if (!passwordConfigured(password)) throw new Error("Administrator password is not configured");
  const payload = encode(encoder.encode(JSON.stringify({ email: ADMIN_EMAIL, exp: Math.floor(now / 1000) + SESSION_SECONDS })));
  const signature = await crypto.subtle.sign("HMAC", await signingKey(password), encoder.encode(payload));
  return `${payload}.${encode(new Uint8Array(signature))}`;
}
export async function verifyAdminSession(token: string | null, password: string | undefined, now = Date.now()): Promise<{ email: string } | null> {
  if (!token || token.length > 2048 || !passwordConfigured(password)) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    if (!await crypto.subtle.verify("HMAC", await signingKey(password), decode(parts[1]), encoder.encode(parts[0]))) return null;
    const claims = JSON.parse(new TextDecoder().decode(decode(parts[0])));
    if (claims.email !== ADMIN_EMAIL || typeof claims.exp !== "number" || claims.exp <= now / 1000) return null;
    return { email: ADMIN_EMAIL };
  } catch { return null; }
}
export function sessionCookie(token: string, clear = false): string {
  return `${ADMIN_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${clear ? 0 : SESSION_SECONDS}`;
}
