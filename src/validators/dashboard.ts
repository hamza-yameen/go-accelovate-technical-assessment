export const CATEGORY_EVENT = "category_selected";

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export type DashboardFilters = {
  year?: number;
  month?: number; // 1-12, only used with a year
  date?: string; // YYYY-MM-DD
  from?: string;
  to?: string;
};

// from is inclusive, to is exclusive. Both missing means all time.
export type DateRange = { from?: Date; to?: Date; label: string };

const DAY = 24 * 60 * 60 * 1000;

function parseDay(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00Z`);
  // Rejects dates like 2026-02-31 that JavaScript would roll over.
  return date.toISOString().startsWith(value) ? value : undefined;
}

// Reads the filters from the URL, dropping anything that isn't a valid value.
export function parseFilters(params: Record<string, string | string[] | undefined>) {
  const year = Number(params.year);
  const month = Number(params.month);
  const filters: DashboardFilters = {};
  if (Number.isInteger(year) && year >= 2000 && year <= 2100) filters.year = year;
  if (filters.year && Number.isInteger(month) && month >= 1 && month <= 12) filters.month = month;
  filters.date = parseDay(params.date);
  filters.from = parseDay(params.from);
  filters.to = parseDay(params.to);
  return filters;
}

// A range wins over a single date, which wins over year/month.
// shortcut: days start at midnight UTC (same as PostHog's timestamps); use the directory's
// time zone if admins outside UTC find the day edges confusing.
export function dateRange(filters: DashboardFilters): DateRange {
  const day = (value: string) => new Date(`${value}T00:00:00Z`);

  if (filters.from || filters.to) {
    let from = filters.from ? day(filters.from) : undefined;
    let to = filters.to ? new Date(day(filters.to).getTime() + DAY) : undefined;
    if (from && to && from >= to)
      [from, to] = [new Date(to.getTime() - DAY), new Date(from.getTime() + DAY)];
    const fromLabel = from ? from.toISOString().slice(0, 10) : "the start";
    const toLabel = to ? new Date(to.getTime() - DAY).toISOString().slice(0, 10) : "today";
    return { from, to, label: `${fromLabel} to ${toLabel}` };
  }
  if (filters.date) {
    const from = day(filters.date);
    return { from, to: new Date(from.getTime() + DAY), label: filters.date };
  }
  if (filters.year && filters.month) {
    const from = new Date(Date.UTC(filters.year, filters.month - 1, 1));
    const to = new Date(Date.UTC(filters.year, filters.month, 1));
    return { from, to, label: `${MONTHS[filters.month - 1]} ${filters.year}` };
  }
  if (filters.year) {
    const from = new Date(Date.UTC(filters.year, 0, 1));
    const to = new Date(Date.UTC(filters.year + 1, 0, 1));
    return { from, to, label: String(filters.year) };
  }
  return { label: "All time" };
}
