import { DAYS } from "@/config/field-types";

// The directory's "day" starts at midnight in this time zone, not the server's (often UTC).
export const DIRECTORY_TIME_ZONE = process.env.DIRECTORY_TIME_ZONE || "America/New_York";

export function dailySeed(now = new Date(), timeZone = DIRECTORY_TIME_ZONE) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone }).format(now); // "2026-12-18"
  return `${day}${process.env.DAILY_SEED_SALT ?? ""}`;
}

export type Schedule = {
  startDay?: unknown;
  endDay?: unknown;
  opens?: unknown;
  closes?: unknown;
  timeZone?: unknown;
};

// "open", "closed", or null when the hours are missing or invalid (then nothing is shown).
// Days run from startDay to endDay and may wrap (Friday to Monday). Times are "HH:MM";
// closing before opening means the hours run past midnight.
export function openStatus(schedule: Schedule, now = new Date()): "open" | "closed" | null {
  const { startDay, endDay, opens, closes } = schedule;
  const first = DAYS.indexOf(String(startDay));
  const last = DAYS.indexOf(String(endDay));
  const time = /^\d{2}:\d{2}$/;
  if (first < 0 || last < 0 || !time.test(String(opens)) || !time.test(String(closes))) return null;

  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone: typeof schedule.timeZone === "string" ? schedule.timeZone : DIRECTORY_TIME_ZONE,
      weekday: "long",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
  } catch {
    return null; // unknown time zone
  }
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const today = DAYS.indexOf(part("weekday"));
  const current = `${part("hour")}:${part("minute")}`;

  const openDay = first <= last ? today >= first && today <= last : today >= first || today <= last;
  const inHours =
    String(opens) < String(closes)
      ? current >= String(opens) && current < String(closes)
      : current >= String(opens) || current < String(closes);
  return openDay && inHours ? "open" : "closed";
}

type Point = { lat: number; lng: number };

// Haversine: great-circle distance between two points, in miles.
export function distanceMiles(from: Point, to: Point) {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const a =
    Math.sin(radians(to.lat - from.lat) / 2) ** 2 +
    Math.cos(radians(from.lat)) *
      Math.cos(radians(to.lat)) *
      Math.sin(radians(to.lng - from.lng) / 2) ** 2;
  return 2 * 3958.8 * Math.asin(Math.sqrt(a)); // 3958.8 = Earth's mean radius in miles
}

export function formatDistance(miles: number) {
  return miles < 0.1 ? "Under 0.1 mi" : `${miles < 10 ? miles.toFixed(1) : Math.round(miles)} mi`;
}

// Empty and N/A answers are shown the same way everywhere: "Not provided".
export function provided(text: string | null | undefined): text is string {
  return Boolean(text && text.trim() && text !== "N/A");
}
