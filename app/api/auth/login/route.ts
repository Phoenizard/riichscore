import { env } from "cloudflare:workers";
import { createAdminSession, passwordConfigured, passwordMatches, safeReturnPath, sessionCookie } from "@/lib/admin-session";
export const dynamic = "force-dynamic";
const attempts = new Map<string, { count: number; until: number }>();

export async function POST(request: Request) {
  const url = new URL(request.url);
  if (request.headers.get("origin") !== url.origin) return new Response("Forbidden", { status: 403 });
  if (!passwordConfigured(env.ADMIN_PASSWORD)) return new Response("请先在 Cloudflare 设置 ADMIN_PASSWORD 密钥，至少 12 个字符。", { status: 503, headers: { "Cache-Control": "no-store" } });
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const now = Date.now();
  for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
  const attempt = attempts.get(ip);
  if (attempt && attempt.count >= 5) return new Response("尝试次数过多，请一分钟后重试。", { status: 429, headers: { "Retry-After": "60", "Cache-Control": "no-store" } });
  if (attempts.size > 10000 && !attempt) return new Response("请稍后重试。", { status: 429 });
  attempts.set(ip, { count: (attempt?.count ?? 0) + 1, until: attempt?.until ?? now + 60000 });
  if (Number(request.headers.get("content-length")) > 4096) return new Response("Request too large", { status: 413 });
  const text = await request.text();
  if (text.length > 4096) return new Response("Request too large", { status: 413 });
  const form = new URLSearchParams(text);
  const returnTo = safeReturnPath(form.get("return_to"));
  if (!await passwordMatches(form.get("password") ?? "", env.ADMIN_PASSWORD)) {
    return new Response(null, { status: 303, headers: { Location: `/login?error=1&return_to=${encodeURIComponent(returnTo)}`, "Cache-Control": "no-store" } });
  }
  attempts.delete(ip);
  return new Response(null, { status: 303, headers: { Location: returnTo, "Set-Cookie": sessionCookie(await createAdminSession(env.ADMIN_PASSWORD)), "Cache-Control": "no-store" } });
}
