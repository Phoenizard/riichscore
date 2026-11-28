import { env } from "cloudflare:workers";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import { isOrganizer, privateJson as json } from "@/lib/availability-server";
import { WEEK, normalizeDays } from "@/lib/availability";
export const dynamic = "force-dynamic";
export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return json({ error: "请先登录组织者账号。" }, 401);
  if (!isOrganizer(user)) return json({ error: "仅组织者可查看。" }, 403);
  const { results } = await env.DB!.prepare("SELECT nickname,days,notes,created_at,updated_at FROM availability_responses WHERE week=? ORDER BY updated_at DESC").bind(WEEK).all();
  return json(results.map(r => ({ nickname: r.nickname, days: normalizeDays(JSON.parse(r.days as string)), notes: r.notes, updatedAt: r.updated_at })));
}
