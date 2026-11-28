import test from "node:test";
import assert from "node:assert/strict";
import { calculateHand, emptyHand, type HandInput } from "./hand-calculator.ts";
const tiles = (s: string) => [...s.matchAll(/([mpsz])(\d+)/g)].flatMap(([, suit, ranks]) => [...ranks].map(n => suit + n));
const score = (hand: string, win: string, extra: Partial<HandInput> = {}) => calculateHand({ ...emptyHand, hand: tiles(hand), win, ...extra });

test("winning tile changes the wait, fu and pinfu; tsumo pinfu is 20 fu", () => {
  const ron = score("m234456p23466s67", "s8", { riichi: 1 });
  assert.deepEqual([ron.han, ron.fu, ron.total], [3, 30, 3900]);
  const closedWait = score("m24456p23466s678", "m3", { riichi: 1 });
  assert.deepEqual([closedWait.han, closedWait.fu, closedWait.total], [2, 40, 2600]);
  const tsumo = score("m234456p23466s67", "s8", { tsumo: true });
  assert.deepEqual([tsumo.han, tsumo.fu, tsumo.child, tsumo.parent, tsumo.total], [3, 20, 700, 1300, 2700]);
});
test("seven distinct pairs are 25 fu; ambiguous sequence hand chooses higher value", () => {
  assert.deepEqual([score("m1199p2255s3388z1", "z1").fu, score("m1199p2255s3388z1", "z1").total], [25, 1600]);
  const r = score("m112233p445566z1", "z1");
  assert.ok(r.yaku.some(y => y.name === "二杯口"));
  assert.ok(!r.yaku.some(y => y.name === "七对子"));
});
test("actual dora and red fives count automatically; M League kiriage", () => {
  const r = score("m234456p23466s67", "s8", { riichi: 1, dora: ["s8"] });
  assert.deepEqual([r.han, r.fu, r.total], [4, 30, 8000]);
  assert.equal(score("m234406p23466s67", "s8", { riichi: 1 }).total, 8000);
  assert.equal(score("m234406p23466s67", "s8", { riichi: 1, dora: ["m5"] }).han, 5);
});
test("dora and extracted north never create a yaku", () => {
  assert.throws(() => score("m456p789s23z11", "s4", { dora: ["z1"], melds: [{ kind: "chi", tiles: tiles("m123") }] }), /没有役/);
  assert.throws(() => score("p456789s23z11", "s4", { mode: 3, nuki: 2, melds: [{ kind: "pon", tiles: tiles("p111") }] }), /没有役/);
});
test("open and concealed kan differ in fu and menzen status", () => {
  const extra = { melds: [{ kind: "kan" as const, tiles: tiles("z5555") }] };
  const open = score("m456p234s66p67", "p8", extra);
  const closed = score("m456p234s66p67", "p8", { melds: [{ kind: "ankan", tiles: tiles("z5555") }] });
  assert.deepEqual([open.fu, closed.fu], [40, 70]);
  const ronTriplet = score("m111p222s333z55p44", "p4");
  assert.equal(ronTriplet.fu, 50);
  assert.ok(ronTriplet.yaku.some(y => y.name === "三暗刻"));
  assert.equal(score("m111p222s333z55p44", "p4", { tsumo: true }).yakuman, 1);
});
test("sanma tsumo loss, actual 1m dora, nuki dora, honba and sticks", () => {
  const r = score("p123456s2346678", "s9", { mode: 3, nuki: 2, dora: ["z4"], tsumo: true, honba: 2, sticks: 1 });
  assert.deepEqual([r.han, r.fu, r.child, r.parent, r.total], [6, 20, 3200, 6200, 10400]);
  const one = score("m111p234s45678z22", "s9", { mode: 3, riichi: 1, dora: ["m1"] });
  assert.equal(one.yaku.find(y => y.name === "宝牌")?.han, 3);
  const dealer = score("p123456s2346678", "s9", { mode: 3, tsumo: true, seat: 0, honba: 1 });
  assert.equal(dealer.total, dealer.child * 2);
  const ron = score("p123456s2346678", "s9", { mode: 3, riichi: 1, honba: 2, sticks: 1 });
  assert.equal(ron.total, 3400);
});
test("M League special yakuman is single; sanma special yakuman is double", () => {
  assert.equal(score("m19p19s19z1234567", "m1").total, 32000);
  assert.equal(score("m19p19s19z1234567", "m1", { mode: 3 }).total, 64000);
  const stacked = score("z1112223334445", "z5", { mode: 3 });
  assert.equal(stacked.yakuman, 5); // big four winds (2), all honors (1), suuankou tanki (2)
});
test("counted yakuman differs between four and three players", () => {
  // Chinitsu + iipeikou + riichi + ippatsu + dora + ura exceed 13 han.
  const extra = { riichi: 1, ippatsu: true, dora: ["p1"], ura: ["p2"] };
  const four = score("p1122334567899", "p9", extra);
  const three = score("p1122334567899", "p9", { ...extra, mode: 3 });
  assert.ok(four.han >= 13);
  assert.equal(four.total, 24000);
  assert.equal(three.total, 32000);
});
test("reject impossible tile counts, sanma chi, malformed melds and context", () => {
  assert.throws(() => score("m11111p234s567z1", "z1"), /手牌区|超过 4 张/);
  assert.throws(() => score("m234456p23466s67", "s8", { mode: 3 }), /不使用/);
  assert.throws(() => score("p456789s23z11", "s4", { mode: 3, melds: [{ kind: "chi", tiles: tiles("s123") }] }), /不能吃/);
  assert.throws(() => score("m456p234s66p67", "p8", { melds: [{ kind: "pon", tiles: tiles("z556") }] }), /同一种牌/);
  assert.throws(() => score("m234456p23466s67", "s8", { ura: ["s8"] }), /立直/);
  assert.throws(() => score("m234456p23466s67", "s8", { special: "rinshan", tsumo: true }), /开杠/);
  assert.throws(() => score("m234456p23466s67", "s8", { ippatsu: true }), /立直/);
  assert.throws(() => score("p123456s2346678", "s9", { mode: 3, nuki: 1, special: "first", tsumo: true }), /首次自摸/);
});
test("double-wind pair is 2 fu in M League and 4 fu in sanma", () => {
  const extra: Partial<HandInput> = { seat: 0, round: 0, tsumo: true, special: "last", melds: [{ kind: "pon", tiles: tiles("p222") }] };
  assert.equal(score("p456s333z11s67", "s8", extra).fu, 30);
  assert.equal(score("p456s333z11s67", "s8", { ...extra, mode: 3 }).fu, 40);
});
test("dora added by other players' kans is allowed, and counts repeatedly", () => {
  const r = score("m234456p23466s67", "s8", { riichi: 1, dora: ["s8", "s8"] });
  assert.equal(r.han, 5);
});
