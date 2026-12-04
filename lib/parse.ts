// Turns "Send 15,000 cNGN every Friday to Ada" into a structured rule.
// Deterministic on purpose: the agent must never guess about money.
import { TOKENS } from "./config.ts";
import type { Token } from "./config.ts";

export type Frequency = "daily" | "weekly" | "monthly";

export type AllowanceRule = {
  amount: string; // plain decimal, e.g. "15000" or "2.5"
  token: Token;
  frequency: Frequency;
  weekday?: number; // 0 = Sunday
  monthDay?: number; // 1-28
  hour: number;
  minute: number;
  recipientLabel: string;
};

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const DAY_NAMES = DAYS.map((d) => d[0].toUpperCase() + d.slice(1));
export const PERIOD = { daily: "day", weekly: "week", monthly: "month" } as const;

export type ParseResult = { ok: true; rule: AllowanceRule } | { ok: false; missing: string[] };

export function parseInstruction(input: string): ParseResult {
  const missing: string[] = [];
  let text = input.replace(/(\d),(?=\d{3})/g, "$1");

  // Take the time and the day-of-month out first so they are never read as the amount.
  let hour = 9, minute = 0;
  const time = text.match(/\bat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i);
  if (time) {
    hour = +time[1]; minute = +(time[2] ?? 0);
    const half = time[3]?.toLowerCase();
    const bad = half ? hour < 1 || hour > 12 : hour > 23;
    if (bad || minute > 59) missing.push("a valid time (e.g. at 9am or at 14:30)");
    if (half) hour = (hour % 12) + (half === "pm" ? 12 : 0);
    text = text.replace(time[0], " ");
  }
  const ordinal = text.match(/\b(\d{1,2})(?:st|nd|rd|th)\b/i);
  if (ordinal) text = text.replace(ordinal[0], " ");
  const t = text.toLowerCase();

  const numbers = [...t.matchAll(/(-?)(?<![\w.])(\d+(?:\.\d+)?)(k)?(?![\d.])/g)];
  let amount = "";
  if (numbers.length === 1 && !numbers[0][1]) {
    const [, , n, k] = numbers[0];
    amount = k ? String(Math.round(parseFloat(n) * 1000)) : n;
  }
  if (!(parseFloat(amount) > 0)) missing.push(numbers.length > 1 ? "one single amount" : "the amount");

  const found = TOKENS.filter((tk) => [tk.symbol, ...tk.aliases].some((a) => new RegExp(`(?<![a-z])${a.toLowerCase()}(?![a-z])`).test(t)));
  if (found.length !== 1) missing.push(`one currency (${TOKENS.map((x) => x.symbol).join(", ")})`);

  let frequency: Frequency | undefined;
  let weekday: number | undefined;
  let monthDay: number | undefined;
  const days = DAYS.map((d, i) => (new RegExp(`\\b${d}s?\\b`).test(t) ? i : -1)).filter((i) => i >= 0);
  const unsupported = /\b(every other|every \d+|twice|biweekly|fortnight\w*|hourly|every hour|year\w*)\b/.test(t) || days.length > 1;
  if (!unsupported) {
    if (/\b(daily|(every|each|per|a) day)\b/.test(t)) frequency = "daily";
    else if (/\b(monthly|month)\b/.test(t)) {
      frequency = "monthly";
      monthDay = ordinal ? +ordinal[1] : 1;
      if (monthDay < 1 || monthDay > 28) missing.push("a day of the month between 1 and 28");
    } else if (days.length || /\b(weekly|week)\b/.test(t)) {
      frequency = "weekly";
      weekday = days[0] ?? 5;
    }
  }
  if (!frequency) missing.push("one schedule: every day, one weekday, or monthly");

  const who = text.match(/\bto\s+(?:my\s+)?([\p{L}' -]+)/iu);
  const recipientLabel =
    who?.[1].split(/\s+(?:every|each|on|weekly|monthly|daily|wallet)\b/i)[0].replace(/'s\s*$/, "").trim() || "my child";

  if (missing.length) return { ok: false, missing };
  return { ok: true, rule: { amount, token: found[0], frequency: frequency!, weekday, monthDay, hour, minute, recipientLabel } };
}

export function describeSchedule(r: Pick<AllowanceRule, "frequency" | "weekday" | "monthDay" | "hour" | "minute">): string {
  const at = ` at ${String(r.hour).padStart(2, "0")}:${String(r.minute).padStart(2, "0")}`;
  if (r.frequency === "daily") return `every day${at}`;
  if (r.frequency === "weekly") return `every ${DAY_NAMES[r.weekday ?? 5]}${at}`;
  return `on day ${r.monthDay ?? 1} of every month${at}`;
}

/** First scheduled time, in the parent's own time zone. */
export function nextRun(r: AllowanceRule, from = new Date()): Date {
  const d = new Date(from);
  d.setHours(r.hour, r.minute, 0, 0);
  if (r.frequency === "daily") {
    if (d <= from) d.setDate(d.getDate() + 1);
  } else if (r.frequency === "weekly") {
    d.setDate(d.getDate() + (((r.weekday ?? 5) - d.getDay() + 7) % 7));
    if (d <= from) d.setDate(d.getDate() + 7);
  } else {
    d.setDate(r.monthDay ?? 1);
    if (d <= from) d.setMonth(d.getMonth() + 1);
  }
  return d;
}

export function formatAmount(n: string | number, symbol: string) {
  return `${Number(n).toLocaleString("en-US", { maximumFractionDigits: 6 })} ${symbol}`;
}
