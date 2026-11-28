"use client";

import { useEffect, useRef, useState } from "react";
import Header from "./header";
import { rules, settle, standings, validateMatch, points, type Match, type Mode } from "@/lib/scoring";

const blank = (mode: Mode) => Array.from({ length: mode }, () => ({ name: "", score: "" }));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const tone = (n: number) => n < 0 ? "negative" : n > 0 ? "positive" : "";

export default function Scorebook() {
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [mode, setMode] = useState<Mode>(4);
  const [date, setDate] = useState("");
  const [players, setPlayers] = useState(blank(4));
  const [editing, setEditing] = useState<string | null>(null);
  const [seatsKnown, setSeatsKnown] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const draftId = useRef("");

  async function load() {
    setError("");
    try {
      const response = await fetch("/api/matches", { cache: "no-store" });
      if (!response.ok) throw Error("未能读取云端记录，请重试。");
      setMatches(await response.json());
    } catch { setError("未能读取云端记录，请检查网络后重试。"); }
  }
  useEffect(() => { setDate(today()); draftId.current = crypto.randomUUID(); void load(); }, []);

  function reset(nextMode: Mode = mode) {
    setEditing(null); setPlayers(blank(nextMode)); setSeatsKnown(true); setDate(today());
    draftId.current = crypto.randomUUID(); setError("");
  }
  function switchMode(next: Mode) { setMode(next); reset(next); setNotice(""); }
  function edit(match: Match) {
    setMode(match.mode); setDate(match.date); setEditing(match.id); setSeatsKnown(match.seatsKnown);
    setPlayers(match.players.map(p => ({ name: p.name, score: String(p.score / 100) })));
    setError(""); setNotice(""); document.getElementById("entry")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice("");
    let match: Match;
    try {
      if (players.some(p => !p.score.trim())) throw Error("请填齐每位选手的最终点数。");
      match = validateMatch({ id: editing || draftId.current, date, mode, seatsKnown, players: players.map(p => ({ name: p.name, score: Number(p.score) * 100 })) });
    } catch (e) { setError((e as Error).message); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/matches", { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify([match]) });
      if (!response.ok) { const body = await response.json().catch(() => ({})) as { error?: string }; throw Error(body.error || "保存失败，请重试。"); }
      setMatches(previous => (editing ? previous!.map(m => m.id === match.id ? match : m) : [...previous!.filter(m => m.id !== match.id), match]).sort((a, b) => a.date.localeCompare(b.date)));
      setNotice(editing ? "已更新" : "已保存"); reset();
    } catch (e) { setError(e instanceof TypeError ? "网络连接失败，内容仍保留，请重试。" : (e as Error).message); }
    finally { setBusy(false); }
  }
  async function remove(match: Match) {
    if (!confirm(`删除 ${match.date} 的这场对局？排行榜会同步更新。`)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/matches?id=${encodeURIComponent(match.id)}`, { method: "DELETE" });
      if (!response.ok) throw Error("删除失败，请重试。");
      setMatches(previous => previous!.filter(m => m.id !== match.id));
      if (editing === match.id) reset();
      setNotice("已删除");
    } catch { setError("删除未完成，请检查网络后重试。"); } finally { setBusy(false); }
  }

  const list = (matches || []).filter(m => m.mode === mode);
  const board = standings(matches || [], mode);
  const names = [...new Set((matches || []).flatMap(m => m.players.map(p => p.name)))].sort();
  const sum = players.reduce((n, p) => n + (Number(p.score) || 0) * 100, 0);
  const complete = players.every(p => p.name.trim() && p.score.trim());
  const preview = complete && sum === rules[mode].total ? settle({ mode, players: players.map(p => ({ name: p.name, score: Number(p.score) * 100 })) }) : [];

  return <><Header /><main className="container">
    <div className="intro"><div><h1>半庄记分册</h1></div><a className="text-link" href="/scoring#settlement">积分公式与速查表 <span>↗</span></a></div>
    <div className="mode-bar"><div className="segmented" aria-label="麻将类型">{([4, 3] as Mode[]).map(n => <button key={n} aria-pressed={mode === n} disabled={busy} className={mode === n ? "active" : ""} onClick={() => switchMode(n)}>{n === 4 ? "四人麻将" : "三人麻将"}</button>)}</div></div>
    <div aria-live="polite">{notice && <p className="message success">{notice}</p>}{error && <p className="message error" role="alert">{error} {!matches && <button onClick={load}>重新读取</button>}</p>}</div>
    <div className="dashboard">
      <section className="panel leaderboard" aria-labelledby="board-title"><div className="section-head"><div><h2 id="board-title">累计排行榜</h2></div><span className="badge">{list.length} 场 · {board.length} 位选手</span></div>
        {matches === null ? <div className="empty">{error ? "等待重新连接云端" : "正在读取云端记录…"}</div> : !board.length ? <div className="empty"><h3>还没有{mode === 3 ? "三麻" : "四麻"}记录</h3></div> : <div className="table-scroll"><table className="rank-table"><thead><tr><th>名次</th><th>选手</th><th className="numeric">累计积分</th><th className="numeric">场数</th><th className="numeric">场均积分</th></tr></thead><tbody>{board.map(p => {
          const rank = board.findIndex(r => r.points === p.points) + 1;
          return <tr key={p.name}><td>{rank}</td><th scope="row"><a className="player-name player-link" href={`/player?name=${encodeURIComponent(p.name)}&mode=${mode}`}>{p.name}</a></th><td className="numeric">{points(p.points)}</td><td className="numeric muted">{p.games}</td><td className="numeric">{points(p.points / p.games)}</td></tr>;
        })}</tbody></table></div>}
      </section>
      <section className="panel entry" id="entry" aria-labelledby="entry-title"><div className="section-head"><div><h2 id="entry-title">{editing ? "修改对局" : "录入半庄"}</h2></div></div>
        <form onSubmit={save}><fieldset disabled={busy || !matches}><label className="field-label" htmlFor="date">对局日期</label><input id="date" type="date" required value={date} onChange={e => setDate(e.target.value)} />
          <div className="entry-labels"><span>{seatsKnown ? "开局座次 / 选手" : "选手（截图顺序）"}</span><span>最终点数 ×100</span></div>
          <datalist id="player-names">{names.map(name => <option key={name} value={name} />)}</datalist>
          <div className="player-inputs">{players.map((p, i) => <div className="player-input" key={i}><span className="seat">{seatsKnown ? ["东", "南", "西", "北"][i] : i + 1}</span><input aria-label={`选手${i + 1}姓名`} list="player-names" autoComplete="off" maxLength={60} placeholder="选择或输入姓名" required value={p.name} onChange={e => setPlayers(players.map((p, j) => j === i ? { ...p, name: e.target.value } : p))} /><input aria-label={`选手${i + 1}点数（百点）`} type="number" step="1" placeholder={mode === 4 ? "250" : "350"} required value={p.score} onChange={e => setPlayers(players.map((p, j) => j === i ? { ...p, score: e.target.value } : p))} /></div>)}</div>
          {!seatsKnown && <label className="checkbox"><input type="checkbox" checked={false} onChange={() => setSeatsKnown(true)} /> 已按实际开局座次排列</label>}
          <div className={`sum-line ${sum === rules[mode].total ? "balanced" : ""}`}><span>点数合计</span><strong>{sum.toLocaleString()} <small>/ {rules[mode].total.toLocaleString()}</small></strong></div>
          {preview.length > 0 && <div className="settlement-preview" aria-label="结算预览">{preview.map(p => <span key={p.seat}>{p.name || `选手${p.seat + 1}`} <b className={tone(p.points)}>{points(p.points)}</b></span>)}</div>}
          <button className="primary save-button" type="submit">{busy ? "正在保存…" : editing ? "保存修改" : "保存这场半庄"}<span>＋</span></button>
          {editing && <button type="button" className="cancel-button" onClick={() => reset()}>取消修改</button>}

        </fieldset></form>
      </section>
    </div>
    <section className="history" aria-labelledby="history-title"><div className="section-head"><div><h2 id="history-title">对局记录</h2></div></div>
      {matches && !list.length && <div className="history-empty">暂无对局记录</div>}
      <div className="matches">{[...list].reverse().map((m, i) => <article className="match-card" key={m.id}><div className="match-heading"><div><strong>{m.date.replaceAll("-", ".")}</strong><span className="muted">第 {list.length - i} 场</span></div><div className="match-actions"><button disabled={busy} onClick={() => edit(m)}>修改</button><button disabled={busy} className="delete" onClick={() => remove(m)}>删除</button></div></div><div className="match-players" style={{ "--players": mode } as React.CSSProperties}>{settle(m).map(p => <div className="match-player" key={p.seat}><div><span className={`place place-${p.rank}`}>{p.rank}</span><strong>{p.name}</strong></div><div className="match-score"><span className={tone(p.score)}>{p.score.toLocaleString()}<small> 点</small></span><b className={tone(p.points)}>{points(p.points)}<small> pt</small></b></div></div>)}</div></article>)}</div>
    </section>

  </main></>;
}
