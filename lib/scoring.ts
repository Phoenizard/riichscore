export type Mode = 3 | 4;
export type Player = { name: string; score: number };
export type Match = { id: string; date: string; mode: Mode; players: Player[]; seatsKnown: boolean };

export const rules = {
  4: { label: "四人麻将", total: 100000, base: 30000, bonus: [500, 100, -100, -300] },
  3: { label: "三人麻将", total: 105000, base: 35000, bonus: [150, 0, -150] },
};

// Integer tenths keep cumulative league points exact.
export function settle(match: Pick<Match, "mode" | "players">) {
  const rule = rules[match.mode];
  const sorted = match.players.map((p, seat) => ({ ...p, seat, rank: 0, averageRank: 0, points: 0 }))
    .sort((a, b) => b.score - a.score || a.seat - b.seat);
  for (let i = 0; i < sorted.length;) {
    let end = i + 1;
    if (match.mode === 4) while (end < sorted.length && sorted[end].score === sorted[i].score) end++;
    const count = end - i;
    const pool = rule.bonus.slice(i, end).reduce((a, b) => a + b, 0);
    const share = Math.floor(pool / count);
    const extra = pool - share * count;
    for (let j = i; j < end; j++) {
      sorted[j].rank = i + 1;
      sorted[j].averageRank = (i + 1 + end) / 2;
      sorted[j].points = (sorted[j].score - rule.base) / 100 + share + (j - i < extra ? 1 : 0);
    }
    i = end;
  }
  return sorted;
}

export function standings(matches: Match[], mode: Mode) {
  const rows = new Map<string, { name: string; points: number; games: number; places: number }>();
  for (const match of matches.filter(m => m.mode === mode)) {
    for (const p of settle(match)) {
      const row = rows.get(p.name) || { name: p.name, points: 0, games: 0, places: 0 };
      row.points += p.points;
      row.games++;
      row.places += p.averageRank;
      rows.set(p.name, row);
    }
  }
  return [...rows.values()].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, "zh-CN"));
}

export function validateMatch(value: unknown): Match {
  const m = value as Match;
  if (!m || ![3, 4].includes(m.mode) || typeof m.id !== "string" || !/^[\w-]{1,80}$/.test(m.id)) throw Error("对局格式不正确。");
  if (typeof m.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(m.date) || !Number.isFinite(Date.parse(m.date)) || new Date(m.date).toISOString().slice(0, 10) !== m.date) throw Error("请填写有效日期。");
  if (!Array.isArray(m.players) || m.players.length !== m.mode) throw Error("请填齐选手。");
  const players = m.players.map(p => {
    if (!p || typeof p.name !== "string" || !p.name.trim() || p.name.trim().length > 60) throw Error("请填写选手姓名（最多 60 字）。");
    if (!Number.isSafeInteger(p.score) || p.score % 100 !== 0 || Math.abs(p.score) > 10000000) throw Error("点数须为 100 的整数倍。");
    return { name: p.name.trim(), score: p.score };
  });
  if (new Set(players.map(p => p.name)).size !== m.mode) throw Error("同一场不能重复填写选手。");
  if (players.reduce((n, p) => n + p.score, 0) !== rules[m.mode].total) throw Error(`合计应为 ${rules[m.mode].total.toLocaleString()} 点，请先分配完供托。`);
  if (m.seatsKnown === false && new Set(players.map(p => p.score)).size !== players.length) throw Error("同分结算需要开局座次，请按东、南、西、北顺序填写并确认座次。");
  return { id: m.id, date: m.date, mode: m.mode, players, seatsKnown: m.seatsKnown !== false };
}

export function points(value: number) { return `${value > 0 ? "+" : ""}${(value / 10).toFixed(1)}`; }

export function playerResults(matches: Match[], name: string, mode: Mode, from = "", to = "") {
  let total = 0;
  return matches.filter(m => m.mode === mode && (!from || m.date >= from) && (!to || m.date <= to))
    .sort((a, b) => a.date.localeCompare(b.date))
    .flatMap(match => {
      const players = settle(match);
      const player = players.find(p => p.name === name);
      if (!player) return [];
      total += player.points;
      return [{ match, players, player, cumulative: total, tied: players.filter(p => p.rank === player.rank).length > 1 }];
    });
}

export function opponentResults(rows: ReturnType<typeof playerResults>) {
  const opponents = new Map<string, { name: string; games: number; wins: number; draws: number; losses: number; grudge: number }>();
  for (const { player, players } of rows) {
    for (const other of players) {
      if (other.name === player.name) continue;
      const row = opponents.get(other.name) || { name: other.name, games: 0, wins: 0, draws: 0, losses: 0, grudge: 0 };
      row.games++;
      if (player.rank < other.rank) row.wins++;
      else if (player.rank > other.rank) row.losses++;
      else row.draws++;
      row.grudge += other.points - player.points;
      opponents.set(other.name, row);
    }
  }
  return [...opponents.values()].sort((a, b) => b.grudge - a.grudge || b.games - a.games || a.name.localeCompare(b.name, "zh-CN"));
}

export function handPoints(fu: number, han: number, mode: Mode, dealer: boolean) {
  let base = fu * 2 ** (han + 2);
  if (han >= 13 && mode === 3) base = 8000;
  else if (han >= 11) base = 6000;
  else if (han >= 8) base = 4000;
  else if (han >= 6) base = 3000;
  else if (han >= 5 || base >= 2000 || (mode === 4 && base === 1920)) base = 2000;
  const ceil = (n: number) => Math.ceil(n / 100) * 100;
  return { ron: ceil(base * (dealer ? 6 : 4)), child: ceil(base * (dealer ? 2 : 1)), dealer: ceil(base * 2) };
}
