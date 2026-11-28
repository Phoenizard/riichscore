"use client";
import { useState } from "react";
import { calculateHand, emptyHand, normalTile, tileName, type HandInput, type Meld } from "@/lib/hand-calculator";

type Target = "hand" | "win" | "dora" | "ura" | number;
const kinds = { chi: "吃", pon: "碰", kan: "明杠／加杠", ankan: "暗杠" };
const winds = ["东", "南", "西", "北"];
const suits = ["m", "p", "s", "z"];
function Tile({ tile, onClick, label, disabled = false }: { tile: string; onClick: () => void; label: string; disabled?: boolean }) {
  return <button type="button" className="mahjong-tile" onClick={onClick} title={label} aria-label={label} disabled={disabled}><img src={`/tiles/${tile[1]}${tile[0]}.svg`} alt="" width={38} height={52} draggable={false} /></button>;
}
export default function Calculator() {
  const [value, setValue] = useState<HandInput>(emptyHand);
  const [target, setTarget] = useState<Target>("hand");
  const [attempted, setAttempted] = useState(false);
  const open = value.melds.some(m => m.kind !== "ankan");
  let result: ReturnType<typeof calculateHand> | undefined;
  let error = "";
  const ready = !!value.win && value.hand.length === 13 - value.melds.length * 3 && value.melds.every(m => m.tiles.length === (m.kind.includes("kan") ? 4 : 3));
  if (attempted || ready) { try { result = calculateHand(value); } catch (e) { error = (e as Error).message; } }
  function update(patch: Partial<HandInput>) { setValue(v => ({ ...v, ...patch })); }
  function updateMeld(index: number, patch: Partial<Meld>) {
    setValue(v => ({ ...v, melds: v.melds.map((m, i) => i === index ? { ...m, ...patch } : m), ...(patch.kind && patch.kind !== "ankan" ? { riichi: 0, ippatsu: false, ura: [] } : {}) }));
  }
  const selectedTiles = typeof target === "number" ? value.melds[target]?.tiles ?? [] : target === "win" ? value.win ? [value.win] : [] : value[target];
  const limit = typeof target === "number" ? value.melds[target]?.kind.includes("kan") ? 4 : 3 : target === "hand" ? 13 - value.melds.length * 3 : target === "win" ? 1 : 5;
  function add(tile: string) {
    if (typeof target === "number") updateMeld(target, { tiles: [...selectedTiles, tile] });
    else if (target === "win") update({ win: tile });
    else update({ [target]: [...selectedTiles, target === "dora" || target === "ura" ? normalTile(tile) : tile] });
  }
  function remove(field: Target, index: number) {
    if (typeof field === "number") updateMeld(field, { tiles: value.melds[field].tiles.filter((_, i) => i !== index) });
    else if (field === "win") update({ win: "" });
    else update({ [field]: value[field].filter((_, i) => i !== index) });
  }
  function tilesField(field: Target, label: string, tiles: string[], hint: string) {
    return <div className={`tile-field ${target === field ? "selected" : ""}`}>
      <button type="button" className="tile-field-title" onClick={() => setTarget(field)} aria-pressed={target === field}>{label}<span>{hint}</span></button>
      <div className="tile-tray">{tiles.map((t, i) => <Tile key={i} tile={t} onClick={() => remove(field, i)} label={`移除${label}第 ${i + 1} 张：${tileName(t)}`} />)}<button type="button" className="add-tile" aria-label={`向${label}添加牌`} onClick={() => setTarget(field)}>＋</button></div>
    </div>;
  }
  function example() {
    const three = value.mode === 3;
    setValue({ ...emptyHand, mode: value.mode, hand: three ? ["p1", "p2", "p3", "p4", "p5", "p6", "s2", "s3", "s4", "s6", "s6", "s7", "s8"] : ["m2", "m3", "m4", "m4", "m5", "m6", "p2", "p3", "p4", "p6", "p6", "s6", "s7"], win: three ? "s9" : "s8", riichi: 1 });
    setTarget("dora"); setAttempted(true);
  }
  const targetLabel = typeof target === "number" ? `第 ${target + 1} 组副露` : ({ hand: "手牌", win: "和牌张", dora: "宝牌", ura: "里宝牌" })[target];
  return <div className="calculator panel"><div className="calculator-heading"><div className="calc-actions"><button type="button" onClick={example}>试填示例</button><button type="button" onClick={() => { setValue({ ...emptyHand, mode: value.mode }); setTarget("hand"); setAttempted(false); }}>清空</button></div></div>
    <div className="calc-options">
      <label>规则<select aria-label="计算器规则" value={value.mode} onChange={e => { const mode = Number(e.target.value) as 3 | 4; update({ mode, seat: Math.min(value.seat, mode - 1), round: Math.min(value.round, mode === 4 ? 1 : 2), nuki: 0 }); }}><option value={4}>四麻 · M 联赛</option><option value={3}>三麻 · 雀魂</option></select></label>
      <label>和牌方式<select value={value.tsumo ? "tsumo" : "ron"} onChange={e => update({ tsumo: e.target.value === "tsumo", special: "none" })}><option value="ron">荣和</option><option value="tsumo">自摸</option></select></label>
      <label>自风<select value={value.seat} onChange={e => update({ seat: Number(e.target.value) })}>{winds.slice(0, value.mode).map((w, i) => <option key={w} value={i}>{w}{i === 0 ? " · 庄家" : " · 子家"}</option>)}</select></label>
      <label>场风<select value={value.round} onChange={e => update({ round: Number(e.target.value) })}>{winds.slice(0, value.mode === 4 ? 2 : 3).map((w, i) => <option key={w} value={i}>{w}场</option>)}</select></label>
    </div>
    <div className="hand-fields">{tilesField("hand", "手牌（不含和牌张）", value.hand, `${value.hand.length} / ${13 - value.melds.length * 3} 张`)}{tilesField("win", "和牌张", value.win ? [value.win] : [], "")}</div>
    <div className="meld-heading"><b>副露与暗杠</b><button type="button" disabled={value.melds.length >= 4} onClick={() => { const index = value.melds.length; update({ melds: [...value.melds, { kind: "pon", tiles: [] }], riichi: 0, ippatsu: false, ura: [] }); setTarget(index); }}>＋ 添加一组</button></div>
    {value.melds.length > 0 && <div className="meld-fields">{value.melds.map((m, i) => <div key={i}><div className="meld-controls"><select aria-label={`第 ${i + 1} 组类型`} value={m.kind} onChange={e => updateMeld(i, { kind: e.target.value as Meld["kind"] })}>{Object.entries(kinds).filter(([k]) => value.mode === 4 || k !== "chi").map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select><button type="button" aria-label={`删除第 ${i + 1} 组`} onClick={() => { update({ melds: value.melds.filter((_, j) => i !== j) }); setTarget("hand"); }}>删除</button></div>{tilesField(i, `第 ${i + 1} 组`, m.tiles, `${m.tiles.length} / ${m.kind.includes("kan") ? 4 : 3} 张`)}</div>)}</div>}
    <div className="dora-fields">{tilesField("dora", "实际宝牌", value.dora, "")}{value.riichi > 0 && tilesField("ura", "实际里宝牌", value.ura, "")}</div>
    <div className="tile-picker"><div className="picker-label"><b>正在选择：{targetLabel}</b></div>{suits.map(s => <div className="tile-palette" key={s}><span>{({ m: "万", p: "筒", s: "索", z: "字" } as Record<string, string>)[s]}</span>{Array.from({ length: s === "z" ? 7 : 9 }, (_, i) => s + (i + 1)).filter(t => value.mode === 4 || !/^m[2-8]$/.test(t)).concat(s !== "z" && (value.mode === 4 || s !== "m") && target !== "dora" && target !== "ura" ? [s + "0"] : []).map(tile => <Tile key={tile} tile={tile} label={`选择${tileName(tile)}`} onClick={() => add(tile)} disabled={target !== "win" && selectedTiles.length >= limit} />)}</div>)}</div>
    <div className="calc-options conditions"><label>立直<select value={value.riichi} disabled={open} onChange={e => { const riichi = Number(e.target.value); update({ riichi, ...(riichi === 0 ? { ippatsu: false, ura: [] } : {}) }); if (!riichi && target === "ura") setTarget("hand"); }}><option value={0}>未立直</option><option value={1}>立直</option><option value={2}>双立直</option></select></label>
      <label>特殊和牌<select value={value.special} onChange={e => update({ special: e.target.value as HandInput["special"] })}><option value="none">普通和牌</option><option value="last">{value.tsumo ? "海底摸月" : "河底捞鱼"}</option>{value.tsumo ? <><option value="rinshan">岭上开花</option><option value="first">{value.seat === 0 ? "天和" : "地和"}</option></> : <option value="chankan">抢杠</option>}</select></label>
      <label className="calc-check"><input type="checkbox" checked={value.ippatsu} disabled={!value.riichi} onChange={e => update({ ippatsu: e.target.checked })} />一发</label>
      {value.mode === 3 && <label>拔北张数<input type="number" min={0} max={4} value={value.nuki} onChange={e => update({ nuki: Number(e.target.value) })} /></label>}
    </div>
    <details className="calc-details"><summary>本场与供托</summary><div className="calc-options"><label>本场数<input type="number" min={0} value={value.honba} onChange={e => update({ honba: Number(e.target.value) })} /></label><label>供托立直棒<input type="number" min={0} value={value.sticks} onChange={e => update({ sticks: Number(e.target.value) })} /></label></div></details>
    <div className="calculate-action"><button className="primary" type="button" onClick={() => setAttempted(true)}>计算和牌点数</button></div>
    <div aria-live="polite">{error && <p className="message error calc-error">{error}</p>}{result && <div className="calc-result"><div className="result-total"><div><p className="eyebrow">和牌收入</p><strong>{result.total.toLocaleString()}<small> 点</small></strong></div><span className="result-han">{result.yakuman ? `${result.yakuman === 1 ? "" : result.yakuman + " 倍"}役满` : `${result.han} 番 · ${result.fu} 符`}</span></div><p className="payment-line">{value.tsumo ? value.seat === 0 ? `其余 ${value.mode - 1} 家各付 ${result.child.toLocaleString()} 点` : `庄家付 ${result.parent.toLocaleString()} 点，${value.mode === 4 ? "其余两位子家各" : "另一位子家"}付 ${result.child.toLocaleString()} 点` : `放铳者支付 ${result.ron.toLocaleString()} 点`}{result.supply > 0 ? `；另收供托 ${result.supply.toLocaleString()} 点` : ""}</p><div className="yaku-chips">{result.yaku.map((y, i) => <span key={i}>{y.name}<b>{y.yakuman ? `${y.yakuman > 1 ? y.yakuman + " 倍" : ""}役满` : `${y.han} 番`}</b></span>)}</div></div>}</div>
  </div>;
}
