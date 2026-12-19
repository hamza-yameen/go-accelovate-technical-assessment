import { describe, expect, it } from "vitest";
import { dateRange, parseFilters } from "@/validators/dashboard";

const iso = (d?: Date) => d?.toISOString().slice(0, 10);

describe("parseFilters", () => {
  it("drops invalid values and a month without a year", () => {
    expect(parseFilters({ year: "abc", month: "5", date: "2026-02-31", from: "x" })).toEqual({});
    expect(parseFilters({ year: "2026", month: "13" })).toEqual({ year: 2026 });
  });
});

describe("dateRange", () => {
  it("covers a whole month, a year and a single day", () => {
    const month = dateRange({ year: 2026, month: 12 });
    expect([iso(month.from), iso(month.to), month.label]).toEqual([
      "2026-12-01",
      "2027-01-01",
      "December 2026",
    ]);
    const year = dateRange({ year: 2025 });
    expect([iso(year.from), iso(year.to)]).toEqual(["2025-01-01", "2026-01-01"]);
    const day = dateRange({ date: "2026-03-05", year: 2020 });
    expect([iso(day.from), iso(day.to)]).toEqual(["2026-03-05", "2026-03-06"]);
  });

  it("includes the To day and puts a reversed range in order", () => {
    const range = dateRange({ from: "2026-03-10", to: "2026-03-01" });
    expect([iso(range.from), iso(range.to)]).toEqual(["2026-03-01", "2026-03-11"]);
    expect(dateRange({ to: "2026-03-01" }).from).toBeUndefined();
  });

  it("is all time with no filters", () => {
    expect(dateRange({})).toEqual({ label: "All time" });
  });
});
