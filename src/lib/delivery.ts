/**
 * Delivery promises are worked out from the store's real handling and transit
 * days. The dispatch cut-off is a real clock, set in the admin.
 */
export type DeliveryRules = {
  handlingDays: number;
  transitMinDays: number;
  transitMaxDays: number;
  cutoffHour: number;
  timezone: string;
};

export type DeliveryWindow = {
  /** ISO dates, so server and client can both format them. */
  dispatch: string;
  from: string;
  to: string;
  /** Minutes until today's cut-off. null when today's has passed or today is a day off. */
  cutoffInMinutes: number | null;
};

const DAY = 86_400_000;

function clock(now: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "numeric",
    minute: "numeric",
    weekday: "short",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { hour: Number(get("hour")), minute: Number(get("minute")), weekday: get("weekday") };
}

const isWeekend = (d: Date, tz: string) => ["Sat", "Sun"].includes(clock(d, tz).weekday);

function addWorkingDays(from: Date, days: number, tz: string): Date {
  let d = new Date(from);
  let left = days;
  while (left > 0) {
    d = new Date(d.getTime() + DAY);
    if (!isWeekend(d, tz)) left--;
  }
  while (isWeekend(d, tz)) d = new Date(d.getTime() + DAY);
  return d;
}

export function deliveryWindow(rules: DeliveryRules, now = new Date()): DeliveryWindow {
  const c = clock(now, rules.timezone);
  const workingToday = !["Sat", "Sun"].includes(c.weekday);
  const beforeCutoff = c.hour < rules.cutoffHour;
  const minutes = workingToday && beforeCutoff ? (rules.cutoffHour - c.hour) * 60 - c.minute : null;
  const start = minutes === null ? addWorkingDays(now, 1, rules.timezone) : now;
  const dispatch = addWorkingDays(start, Math.max(0, rules.handlingDays), rules.timezone);
  return {
    dispatch: dispatch.toISOString(),
    from: addWorkingDays(dispatch, rules.transitMinDays, rules.timezone).toISOString(),
    to: addWorkingDays(dispatch, rules.transitMaxDays, rules.timezone).toISOString(),
    cutoffInMinutes: minutes,
  };
}

export function shortDate(iso: string | Date, withWeekday = false): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    ...(withWeekday ? { weekday: "short" } : {}),
    timeZone: "UTC",
  }).format(new Date(iso));
}

export function dateRange(from: string | Date, to: string | Date): string {
  const a = new Date(from);
  const b = new Date(to);
  if (a.getUTCMonth() === b.getUTCMonth()) {
    return a.getUTCDate() === b.getUTCDate() ? shortDate(b) : `${a.getUTCDate()} to ${shortDate(b)}`;
  }
  return `${shortDate(a)} to ${shortDate(b)}`;
}

export function countdown(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.max(0, Math.round(minutes % 60));
  return h ? `${h} hr ${m} min` : `${m} min`;
}
