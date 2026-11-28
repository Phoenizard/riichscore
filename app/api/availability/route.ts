import { env } from "cloudflare:workers";
import { WEEK, validateAnswer, normalizeDays } from "@/lib/availability";
import { privateJson as json, tokenHash } from "@/lib/availability-server";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const hash = await tokenHash(request);
  if (!hash) return json({ error: "需要本人的修改链接。" }, 401);
  const row = await env.DB!.prepare("SELECT nickname, days, notes, updated_at FROM availability_responses WHERE token_hash=? AND week=?").bind(hash, WEEK).first();
  if (!row) return json({ error: "未找到这份登记，请检查修改链接。" }, 404);
  return json({ nickname: row.nickname, days: normalizeDays(JSON.parse(row.days as string)), notes: row.notes, updatedAt: row.updated_at });
}
export async function PUT(request: Request) {
  const hash = await tokenHash(request);
  if (!hash) return json({ error: "缺少有效的修改凭证。" }, 401);
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return json({ error: "不允许跨站提交。" }, 403);
  if (Number(request.headers.get("content-length")) > 16000) return json({ error: "内容过长。" }, 413);
  let answer;
  try { const raw = await request.text(); if (raw.length > 16000) throw Error("内容过长。"); answer = validateAnswer(JSON.parse(raw)); } catch (e) { return json({ error: e instanceof Error ? e.message : "格式错误。" }, 400); }
  const now = Date.now();
  await env.DB!.prepare(`INSERT INTO availability_responses (token_hash,week,nickname,days,notes,created_at,updated_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(token_hash) DO UPDATE SET nickname=excluded.nickname,days=excluded.days,notes=excluded.notes,updated_at=excluded.updated_at WHERE availability_responses.week=excluded.week`).bind(hash, WEEK, answer.nickname, JSON.stringify(answer.days), answer.notes, now, now).run();
  return json({ ok: true, updatedAt: now });
}
