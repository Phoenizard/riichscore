export const WEEK = "2026-11-02";
export const DAYS = ["周一 · 11/2", "周二 · 11/3", "周三 · 11/4", "周四 · 11/5", "周五 · 11/6", "周六 · 11/7", "周日 · 11/8"];
export type Day = {
  morning: boolean;
  afternoon: boolean;
  evening: boolean;
  maybe: boolean;
  // Retained for previously saved answers; not exposed as signup choices.
  status: "available" | "unavailable" | "unsure";
};
export type Answer = { nickname: string; days: Day[]; notes: string };
export const emptyDays = (): Day[] => DAYS.map(() => ({ morning: false, afternoon: false, evening: false, maybe: false, status: "unsure" }));
// Additive JSON fields require no table migration or rewrite of existing records.
export function normalizeDays(days: Day[]): Day[] {
  return days.map(d => ({ ...d, morning: d.morning ?? false, maybe: d.maybe ?? false }));
}
export function dayOptions(index: number): [keyof Pick<Day, "morning" | "afternoon" | "evening" | "maybe">, string][] {
  return [...(index >= 5 ? [["morning", "上午就可以！"] as ["morning", string]] : []), ["afternoon", "2–5 点可到"], ["evening", "5 点后来"], ["maybe", "可能可以"]];
}
export function summarizeDay(answers: Answer[], index: number) {
  const confirmed = (slot: "morning" | "afternoon" | "evening") => answers.filter(a => a.days[index][slot] && !a.days[index].maybe).map(a => a.nickname);
  return { morning: confirmed("morning"), afternoon: confirmed("afternoon"), evening: confirmed("evening"), maybe: answers.filter(a => a.days[index].maybe).map(a => a.nickname) };
}
export function dayDescription(day: Day) {
  const slots = [day.morning ? "上午" : "", day.afternoon ? "2–5 点可到" : "", day.evening ? "5 点后来" : ""].filter(Boolean).join(" + ");
  if (day.maybe) return slots ? `可能可以（${slots}）` : "可能可以";
  if (slots) return slots;
  return day.status === "unavailable" ? "不参加（旧答卷）" : "未选择";
}
export function validateAnswer(value: unknown): Answer {
  const v = value as Answer;
  if (!v || typeof v.nickname !== "string" || !v.nickname.trim() || v.nickname.trim().length > 60) throw Error("请填写 1–60 字的群昵称。");
  if (typeof v.notes !== "string" || v.notes.length > 1000) throw Error("备注请控制在 1000 字以内。");
  if (!Array.isArray(v.days) || v.days.length !== 7) throw Error("请填写七天的意愿。");
  const days = v.days.map((d, index) => {
    if (!d || typeof d.afternoon !== "boolean" || typeof d.evening !== "boolean" || (d.morning !== undefined && typeof d.morning !== "boolean") || (d.maybe !== undefined && typeof d.maybe !== "boolean")) throw Error("请选择有效的场次。");
    const morning = d.morning ?? false;
    const maybe = d.maybe ?? false;
    if (morning && index < 5) throw Error("上午场仅限周六、周日。");
    if (!["available", "unavailable", "unsure"].includes(d.status) || (morning || d.afternoon || d.evening) !== (d.status === "available") || (maybe && d.status === "unavailable")) throw Error("场次与当天状态不一致，请重新选择。");
    return { morning, afternoon: d.afternoon, evening: d.evening, maybe, status: d.status };
  });
  return { nickname: v.nickname.trim(), notes: v.notes.trim(), days };
}
