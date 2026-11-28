import { env } from "cloudflare:workers";
import { validateMatch, type Match } from "@/lib/scoring";

export const dynamic = "force-dynamic";
// Sites' owner-private policy controls access; no separate account system.
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function GET() {
  const { results } = await env.DB!.prepare("SELECT * FROM matches ORDER BY date ASC, created_at ASC, id ASC").all();
  return json(results.map(r => ({ id: r.id, date: r.date, mode: r.mode, players: JSON.parse(r.players as string), seatsKnown: !!r.seats_known })));
}

async function read(request: Request): Promise<Match[]> {
  const body = await request.json();
  if (!Array.isArray(body) || !body.length || body.length > 100) throw Error("每次保存 1–100 场对局。");
  return body.map(validateMatch);
}

export async function POST(request: Request) {
  let list;
  try { list = await read(request); } catch (e) { return json({ error: (e as Error).message }, 400); }
  // Stable IDs make retries safe without overwriting edited records.
  await env.DB!.batch(list.map((m, i) => env.DB!.prepare("INSERT OR IGNORE INTO matches (id,date,mode,players,seats_known,created_at) VALUES (?,?,?,?,?,?)")
    .bind(m.id, m.date, m.mode, JSON.stringify(m.players), +m.seatsKnown, Date.now() + i)));
  return json({ ok: true });
}

export async function PUT(request: Request) {
  let m;
  try { const list = await read(request); if (list.length !== 1) throw Error("每次修改一场对局。"); m = list[0]; } catch (e) { return json({ error: (e as Error).message }, 400); }
  const result = await env.DB!.prepare("UPDATE matches SET date=?,mode=?,players=?,seats_known=? WHERE id=?")
    .bind(m.date, m.mode, JSON.stringify(m.players), +m.seatsKnown, m.id).run();
  return result.meta.changes ? json({ ok: true }) : json({ error: "这场对局已被删除，请刷新页面。" }, 404);
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return json({ error: "缺少对局编号。" }, 400);
  await env.DB!.prepare("DELETE FROM matches WHERE id=?").bind(id).run();
  return json({ ok: true });
}
