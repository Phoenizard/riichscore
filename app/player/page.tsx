"use client";

import { useEffect, useState } from "react";
import Header from "../header";
import { playerResults, opponentResults, points, type Match, type Mode } from "@/lib/scoring";

const pageSize = 20;

export default function PlayerPage() {
  const [name, setName] = useState("");
  const [mode, setMode] = useState<Mode>(4);
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [error, setError] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<number | null>(null);
  const [opponent, setOpponent] = useState("");
  const [opponentOrder, setOpponentOrder] = useState("grudge");

  async function load() {
    setError("");
    try {
      const response = await fetch("/api/matches", { cache: "no-store" });
      if (!response.ok) throw Error();
      setMatches(await response.json());
    } catch { setError("未能读取对局记录"); }
  }
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    setName(query.get("name") || "");
    setMode(query.get("mode") === "3" ? 3 : 4);
    void load();
  }, []);

  function resetView() { setPage(1); setSelected(null); setOpponent(""); }
  function switchMode(next: Mode) {
    setMode(next); resetView();
    window.history.replaceState(null, "", `/player?name=${encodeURIComponent(name)}&mode=${next}`);
  }

  const invalidDates = !!(from && to && from > to);
  const rows = invalidDates ? [] : playerResults(matches || [], name, mode, from, to);
  const games = rows.length;
  const total = rows.at(-1)?.cumulative || 0;
  const averageRank = games ? rows.reduce((n, r) => n + r.player.averageRank, 0) / games : 0;
  const opponents = opponentResults(rows);
  if (opponentOrder === "games") opponents.sort((a, b) => b.games - a.games || b.grudge - a.grudge);
  const historyRows = opponent ? rows.filter(r => r.players.some(p => p.name === opponent)) : rows;
  const pages = Math.max(1, Math.ceil(historyRows.length / pageSize));
  const recent = [...historyRows].reverse().slice((page - 1) * pageSize, page * pageSize);
  const currentIndex = selected === null ? games - 1 : Math.min(selected, games - 1);
  const current = rows[currentIndex];
  const values = [0, ...rows.map(r => r.cumulative)];
  const low = Math.min(...values), high = Math.max(...values);
  const range = high - low || 10;
  const x = (index: number) => 65 + index / Math.max(1, games - 1) * 625;
  const y = (value: number) => 195 - (value - low) / range * 165;

  return <><Header /><main className="container profile-container">
    <a className="back-link" href="/">← 排行榜</a>
    <div className="intro profile-intro"><h1>{name || "个人成绩"}</h1></div>
    <div className="profile-filters">
      <div className="segmented" aria-label="麻将类型">{([4, 3] as Mode[]).map(n => <button key={n} aria-pressed={mode === n} className={mode === n ? "active" : ""} onClick={() => switchMode(n)}>{n === 4 ? "四人麻将" : "三人麻将"}</button>)}</div>
      <div className="date-filters"><label>开始日期<input type="date" value={from} onChange={e => { setFrom(e.target.value); resetView(); }} /></label><span>至</span><label>结束日期<input type="date" value={to} onChange={e => { setTo(e.target.value); resetView(); }} /></label><button onClick={() => { setFrom(""); setTo(""); resetView(); }}>全部日期</button></div>
    </div>
    {invalidDates && <p className="message error" role="alert">开始日期不能晚于结束日期</p>}
    {error ? <p className="message error" role="alert">{error}<button onClick={load}>重试</button></p> : matches === null ? <p className="empty">正在读取记录…</p> : <>
      <section className="profile-stats" aria-label="个人统计">{[
        ["累计积分", games ? points(total) : "—"], ["对局场数", String(games)],
        ["场均积分", games ? points(total / games) : "—"], ["平均顺位", games ? averageRank.toFixed(2) : "—"],
      ].map(([label, value]) => <div className="panel" key={label}><span>{label}</span><strong>{value}</strong></div>)}</section>
      {!games ? <div className="history-empty">{invalidDates ? "请选择有效日期范围" : "暂无对局记录"}</div> : <>
        <div className="profile-charts">
          <section className="panel profile-chart"><h2>积分走势</h2>
            <svg viewBox="0 0 720 230" className="trend-chart" role="group" aria-label="累计积分走势">
              {[low, low + range / 2, low + range].map((v, i) => <g key={i}><line x1="65" x2="690" y1={y(v)} y2={y(v)} className="chart-grid" /><text x="55" y={y(v) + 4} textAnchor="end">{(v / 10).toFixed(1)}</text></g>)}
              {low < 0 && high > 0 && <line x1="65" x2="690" y1={y(0)} y2={y(0)} className="chart-zero" />}
              <polyline points={rows.map((r, i) => `${x(i)},${y(r.cumulative)}`).join(" ")} className="chart-line" />
              {rows.map((r, i) => <g key={r.match.id} role="button" tabIndex={0} aria-label={`第${i + 1}场，${r.match.date}，本场${points(r.player.points)}，累计${points(r.cumulative)}`} aria-pressed={currentIndex === i} onClick={() => setSelected(i)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelected(i); } }} className="chart-point"><circle cx={x(i)} cy={y(r.cumulative)} r="13" fill="transparent" /><circle cx={x(i)} cy={y(r.cumulative)} r={currentIndex === i ? 5 : 3} className={currentIndex === i ? "selected" : ""} /><title>{r.match.date} · 本场 {points(r.player.points)} · 累计 {points(r.cumulative)}</title></g>)}
              <text x="65" y="221">第 1 场</text>{games > 1 && <text x="690" y="221" textAnchor="end">第 {games} 场</text>}
            </svg>
            {current && <div className="chart-selection" aria-live="polite"><button aria-label="上一场" disabled={currentIndex <= 0} onClick={() => setSelected(currentIndex - 1)}>‹</button><div><span>{current.match.date} · 第 {currentIndex + 1} 场</span><span>本场 {points(current.player.points)} · 累计 {points(current.cumulative)}</span></div><button aria-label="下一场" disabled={currentIndex >= games - 1} onClick={() => setSelected(currentIndex + 1)}>›</button></div>}
          </section>
          <section className="panel profile-chart"><h2>顺位分布</h2><div className="place-bars">{Array.from({ length: mode }, (_, i) => {
            const count = rows.filter(r => r.player.rank === i + 1).length;
            const percent = count / games * 100;
            return <div className="place-bar" key={i}><span>{i + 1} 位</span><div className="bar-track"><div style={{ width: `${percent}%` }} /></div><span>{count} 场 · {percent.toFixed(1)}%</span></div>;
          })}</div></section>
        </div>
        <section className="history" aria-labelledby="opponents-title">
          <div className="section-head"><h2 id="opponents-title">同桌关系</h2><select className="opponent-sort" aria-label="同桌关系排序" value={opponentOrder} onChange={e => setOpponentOrder(e.target.value)}><option value="grudge">仇恨值从高到低</option><option value="games">同桌场数从多到少</option></select></div>
          <details className="opponent-method"><summary>计算方式</summary><p>仇恨值 = 同桌半庄中「对方积分 − 我的积分」的累计值。正数表示我落后，负数表示我领先；不代表点炮或直接输赢点数。场均差为仇恨值除以同桌场数。</p><p>胜／平／负按我的终局顺位与对方比较：四麻同顺位记平，三麻同点按开局座次判顺位。</p></details>
          <div className="opponent-grid">{opponents.map(p => <article className={`panel opponent-card${opponent === p.name ? " selected" : ""}`} key={p.name}>
            <div className="opponent-heading"><a className="player-link" href={`/player?name=${encodeURIComponent(p.name)}&mode=${mode}`}>{p.name}</a><button aria-label={`查看与${p.name}的共同对局`} onClick={() => { setOpponent(p.name); setPage(1); document.getElementById("player-history")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>同桌 {p.games} 场 ↗</button></div>
            <div className="opponent-points"><div><span>仇恨值</span><strong className={p.grudge > 0 ? "negative" : p.grudge < 0 ? "positive" : ""}>{points(p.grudge)}</strong></div><div><span>场均差</span><strong>{points(p.grudge / p.games)}</strong></div></div>
            <div className="opponent-outcomes"><span>{p.wins} 胜</span><span>{p.draws} 平</span><span>{p.losses} 负</span></div>
            <div className="opponent-bar" aria-hidden="true"><span style={{ flex: p.wins }} /><span style={{ flex: p.draws }} /><span style={{ flex: p.losses }} /></div>
          </article>)}</div>
        </section>
        <section className="history profile-history" id="player-history"><div className="section-head"><h2>{opponent ? `与 ${opponent} 的对局` : "对局记录"}</h2><div className="history-filter">{opponent && <button onClick={() => { setOpponent(""); setPage(1); }}>全部对局</button>}<span className="muted">{historyRows.length} 场</span></div></div>
          <div className="panel"><div className="profile-record-head"><span>日期</span><span>顺位</span><span>最终点数</span><span>本场积分</span></div>
            {recent.map(r => <details className="profile-record" key={r.match.id}><summary><span>{r.match.date}</span><span>{r.tied ? "并列 " : ""}{r.player.rank} 位</span><span>{r.player.score.toLocaleString()}</span><span>{points(r.player.points)}</span></summary>
              <div className="table-scroll"><table><thead><tr><th>选手</th><th>顺位</th><th className="numeric">最终点数</th><th className="numeric">积分</th></tr></thead><tbody>{r.players.map(p => <tr key={p.name}><th scope="row"><a className="player-link" href={`/player?name=${encodeURIComponent(p.name)}&mode=${mode}`}>{p.name}</a></th><td>{r.players.filter(other => other.rank === p.rank).length > 1 ? "并列 " : ""}{p.rank} 位</td><td className="numeric">{p.score.toLocaleString()}</td><td className="numeric">{points(p.points)}</td></tr>)}</tbody></table></div>
            </details>)}
          </div>
          {pages > 1 && <div className="profile-pagination"><button disabled={page === 1} onClick={() => setPage(page - 1)}>上一页</button><span>{page} / {pages}</span><button disabled={page === pages} onClick={() => setPage(page + 1)}>下一页</button></div>}
        </section>
      </>}
    </>}
  </main></>;
}
