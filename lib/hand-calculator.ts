import Majiang from "@kobalab/majiang-core";
import { handPoints, type Mode } from "./scoring.ts";

export type Meld = { kind: "chi" | "pon" | "kan" | "ankan"; tiles: string[] };
export type HandInput = {
  mode: Mode; hand: string[]; win: string; melds: Meld[]; dora: string[]; ura: string[];
  tsumo: boolean; seat: number; round: number; riichi: number; ippatsu: boolean;
  special: "none" | "last" | "rinshan" | "chankan" | "first";
  nuki: number; honba: number; sticks: number;
};
export const emptyHand: HandInput = {
  mode: 4, hand: [], win: "", melds: [], dora: [], ura: [], tsumo: false,
  seat: 1, round: 0, riichi: 0, ippatsu: false, special: "none", nuki: 0, honba: 0, sticks: 0,
};
export const normalTile = (tile: string) => tile.replace("0", "5");
export function tileName(tile: string) {
  if (!tile) return "未选择";
  const n = Number(tile[1]);
  return tile[0] === "z" ? ["", "东", "南", "西", "北", "白", "发", "中"][n]
    : `${n === 0 ? "赤五" : "一二三四五六七八九"[n - 1]}${({ m: "万", p: "筒", s: "索" } as Record<string, string>)[tile[0]]}`;
}
// The library expects indicators; users select the actual dora. Its four-player
// indicator cycle also produces the correct actual tile for sanma 1m/9m.
function indicator(tile: string) {
  const [s, n] = normalTile(tile);
  const cycle = s !== "z" ? "123456789" : Number(n) <= 4 ? "1234" : "567";
  return s + cycle[(cycle.indexOf(n) + cycle.length - 1) % cycle.length];
}
function meldString(m: Meld, mode: Mode) {
  const tiles = m.tiles.map(normalTile).sort();
  const count = m.kind === "kan" || m.kind === "ankan" ? 4 : 3;
  if (tiles.length !== count) throw Error(`每组${count === 4 ? "杠" : "吃／碰"}需要 ${count} 张牌。`);
  if (m.kind === "chi") {
    if (mode === 3) throw Error("三麻不能吃牌。");
    if (tiles[0][0] === "z" || !tiles.every(t => t[0] === tiles[0][0]) || Number(tiles[1][1]) !== Number(tiles[0][1]) + 1 || Number(tiles[2][1]) !== Number(tiles[0][1]) + 2) throw Error("吃牌须为同花色的连续三张牌。");
  } else if (!tiles.every(t => t === tiles[0])) throw Error("碰或杠须为同一种牌。赤五与普通五属于同一种牌。");
  const sorted = [...m.tiles].sort((a, b) => Number(normalTile(a)[1]) - Number(normalTile(b)[1]));
  return sorted[0][0] + sorted.map(t => t[1]).join("") + (m.kind === "ankan" ? "" : "-");
}
const names: Record<string, string> = {
  "ダブル立直": "双立直", "一発": "一发", "門前清自摸和": "门前清自摸和", "河底撈魚": "河底捞鱼",
  "嶺上開花": "岭上开花", "槍槓": "抢杠", "一盃口": "一杯口", "二盃口": "二杯口",
  "三色同順": "三色同顺", "一気通貫": "一气通贯", "混全帯幺九": "混全带幺九", "七対子": "七对子",
  "対々和": "对对和", "三槓子": "三杠子", "混老頭": "混老头", "純全帯幺九": "纯全带幺九",
  "国士無双": "国士无双", "国士無双十三面": "国士无双十三面", "四暗刻単騎": "四暗刻单骑",
  "緑一色": "绿一色", "清老頭": "清老头", "四槓子": "四杠子", "純正九蓮宝燈": "纯正九莲宝灯",
  "九蓮宝燈": "九莲宝灯", "ドラ": "宝牌", "赤ドラ": "赤宝牌", "裏ドラ": "里宝牌",
};
function chinese(name: string) {
  return names[name] ?? name.replace("場風", "场风").replace("自風", "自风").replace("翻牌", "役牌").replace("東", "东").replace("發", "发");
}
export function calculateHand(input: HandInput) {
  const { mode, hand, win, melds, dora, ura, tsumo, seat, round, riichi, ippatsu, special, nuki, honba, sticks } = input;
  if (!win) throw Error("请选择最后的和牌张。");
  if (melds.length > 4 || hand.length !== 13 - melds.length * 3) throw Error(`手牌区应有 ${13 - melds.length * 3} 张牌，不含和牌张与副露。`);
  if (![3, 4].includes(mode) || !Number.isInteger(seat) || seat < 0 || seat >= mode || !Number.isInteger(round) || round < 0 || round > (mode === 4 ? 1 : 2)) throw Error("请选择有效的自风和场风。");
  for (const value of [nuki, honba, sticks]) if (!Number.isInteger(value) || value < 0) throw Error("拔北、本场、供托须为非负整数。");
  if (nuki > 4 || (mode === 4 && nuki)) throw Error("拔北只用于三麻，最多 4 张。");
  const physical = [...hand, win, ...melds.flatMap(m => m.tiles), ...Array<string>(nuki).fill("z4")];
  for (const tile of [...physical, ...dora, ...ura]) {
    if (!/^(?:[mps][0-9]|z[1-7])$/.test(tile)) throw Error("牌张不正确。");
    if (mode === 3 && /^m[02345678]$/.test(tile)) throw Error("三麻不使用二至八万或赤五万。");
  }
  for (const tile of new Set(physical.map(normalTile))) {
    if (physical.filter(t => normalTile(t) === tile).length > 4) throw Error(`${tileName(tile)}超过 4 张（含副露与拔北）。`);
    if (physical.filter(t => t === tile[0] + "0").length > 1) throw Error("每种花色最多一张赤五。");
    if (tile[1] === "5" && tile[0] !== "z" && physical.filter(t => t === tile).length > 3) throw Error(`${tileName(tile)}最多三张普通牌，第四张请选择赤五。`);
  }
  const encodedMelds = melds.map(m => meldString(m, mode));
  const open = melds.some(m => m.kind !== "ankan");
  if (riichi < 0 || riichi > 2 || !Number.isInteger(riichi) || (open && riichi)) throw Error("副露后不能立直。");
  if (ippatsu && (!riichi || special === "rinshan" || special === "first")) throw Error("一发须已立直，且不能与岭上或天和／地和同时成立。");
  if (ura.length && !riichi) throw Error("里宝牌只在立直后计入。");
  const kanCount = melds.filter(m => m.tiles.length === 4).length;
  if (dora.length > 5 || ura.length > 5) throw Error("宝牌和里宝牌各最多填写 5 张；同一宝牌重复翻出可重复选择。");
  if (special === "rinshan" && (!tsumo || !kanCount)) throw Error("岭上开花须为开杠后的自摸；三麻拔北补牌不算岭上开花。");
  if (special === "chankan" && tsumo) throw Error("抢杠须选择荣和。");
  if (special === "first" && (!tsumo || melds.length || nuki || riichi)) throw Error("天和／地和须为无吃碰杠、无拔北、未立直的首次自摸。");
  const concealed = ["m", "p", "s", "z"].map(s => s + hand.filter(t => t[0] === s).map(t => t[1]).join("")).filter(s => s.length > 1).join("");
  const shoupai = Majiang.Shoupai.fromString([concealed, ...encodedMelds].join(","));
  if (tsumo) shoupai.zimo(win);
  const result = Majiang.Util.hule(shoupai, tsumo ? null : win + "+", Majiang.Util.hule_param({
    rule: Majiang.rule({ "連風牌は2符": mode === 4, "切り上げ満貫あり": mode === 4,
      "数え役満あり": mode === 3, "ダブル役満あり": mode === 3, "役満の複合あり": true, "役満パオあり": false }),
    zhuangfeng: round, menfeng: seat, lizhi: riichi, yifa: ippatsu,
    qianggang: special === "chankan", lingshang: special === "rinshan",
    haidi: special === "last" ? (tsumo ? 1 : 2) : 0,
    tianhu: special === "first" ? (seat === 0 ? 1 : 2) : 0,
    baopai: dora.map(indicator), fubaopai: riichi ? ura.map(indicator) : [],
  }));
  if (!result) throw Error("这些牌尚未组成和牌牌型，请检查手牌、副露与和牌张。");
  if (!result.hupai?.length) throw Error("牌型成立，但没有役，不能和牌。宝牌和拔北不能单独作为役。");
  const yaku = result.hupai.map(y => ({ name: chinese(y.name), han: typeof y.fanshu === "number" ? y.fanshu : 0, yakuman: typeof y.fanshu === "string" ? y.fanshu.length : 0 }));
  const yakuman = result.damanguan ?? 0;
  // Extracted north tiles are outside the hand: each gives one nuki bonus and
  // can additionally count as visible/ura dora. Bonuses never create a yaku.
  const nukiHan = yakuman ? 0 : nuki * (1 + [...dora, ...(riichi ? ura : [])].filter(t => t === "z4").length);
  if (nukiHan) yaku.push({ name: "拔北（含北宝牌）", han: nukiHan, yakuman: 0 });
  const han = (result.fanshu ?? 0) + nukiHan;
  const fu = result.fu ?? 0;
  const dealer = seat === 0;
  const payments = yakuman
    ? { ron: yakuman * (dealer ? 48000 : 32000), child: yakuman * (dealer ? 16000 : 8000), dealer: yakuman * 16000 }
    : handPoints(fu, han, mode, dealer);
  const ron = payments.ron + honba * (mode - 1) * 100;
  const child = payments.child + honba * 100;
  const parent = payments.dealer + honba * 100;
  const total = (tsumo ? dealer ? child * (mode - 1) : parent + child * (mode - 2) : ron) + sticks * 1000;
  return { fu, han, yakuman, yaku, ron, child, parent, total, supply: sticks * 1000 };
}
