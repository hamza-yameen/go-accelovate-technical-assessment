import { describe, expect, it } from "vitest";
import { dailySeed, distanceMiles, formatDistance, openStatus, provided } from "@/lib/directory";
import { parseDirectoryQuery } from "@/validators/directory";

const weekdays = { startDay: "Monday", endDay: "Friday", opens: "08:30", closes: "17:00" };
// 2026-12-16 is a Wednesday. 15:00 UTC = 10:00 in New York.
const wednesday10am = new Date("2026-12-16T15:00:00Z");

describe("daily seed", () => {
  it("is the same all day and changes at local midnight", () => {
    const morning = dailySeed(new Date("2026-12-18T06:00:00Z"), "America/New_York"); // 1 am NY
    const night = dailySeed(new Date("2026-12-19T04:30:00Z"), "America/New_York"); // 11:30 pm NY
    const nextDay = dailySeed(new Date("2026-12-19T05:30:00Z"), "America/New_York"); // 0:30 am NY
    expect(morning).toBe(night);
    expect(nextDay).not.toBe(morning);
  });
});

describe("open status", () => {
  it("is open inside the hours on a listed day", () => {
    expect(openStatus({ ...weekdays, timeZone: "America/New_York" }, wednesday10am)).toBe("open");
  });

  it("uses the practice's time zone, not the server's", () => {
    // 10:00 in New York is 07:00 in Los Angeles: before opening.
    expect(openStatus({ ...weekdays, timeZone: "America/Los_Angeles" }, wednesday10am)).toBe(
      "closed",
    );
  });

  it("is closed on days outside the range and at closing time", () => {
    const saturday = new Date("2026-12-19T15:00:00Z");
    expect(openStatus({ ...weekdays, timeZone: "America/New_York" }, saturday)).toBe("closed");
    const fivePm = new Date("2026-12-16T22:00:00Z");
    expect(openStatus({ ...weekdays, timeZone: "America/New_York" }, fivePm)).toBe("closed");
  });

  it("handles day ranges that wrap and hours past midnight", () => {
    const fridayToMonday = {
      startDay: "Friday",
      endDay: "Monday",
      opens: "20:00",
      closes: "02:00",
    };
    const saturday1am = new Date("2026-12-19T06:00:00Z"); // 1 am NY, Saturday
    expect(openStatus({ ...fridayToMonday, timeZone: "America/New_York" }, saturday1am)).toBe(
      "open",
    );
  });

  it("shows nothing when hours are missing or invalid", () => {
    expect(openStatus({ ...weekdays, opens: undefined }, wednesday10am)).toBeNull();
    expect(openStatus({ ...weekdays, startDay: "Funday" }, wednesday10am)).toBeNull();
    expect(openStatus({ ...weekdays, timeZone: "Mars/Olympus" }, wednesday10am)).toBeNull();
  });
});

describe("display helpers", () => {
  it("formats distances and treats empty and N/A alike", () => {
    expect(formatDistance(0.05)).toBe("Under 0.1 mi");
    expect(formatDistance(2.345)).toBe("2.3 mi");
    expect(formatDistance(42.6)).toBe("43 mi");
    expect([provided(null), provided(" "), provided("N/A"), provided("x")]).toEqual([
      false,
      false,
      false,
      true,
    ]);
  });
});

describe("distance", () => {
  it("matches known distances", () => {
    const baltimore = { lat: 39.2904, lng: -76.6122 };
    const washington = { lat: 38.9072, lng: -77.0369 };
    expect(distanceMiles(baltimore, washington)).toBeCloseTo(35.3, 0); // about 35 miles
    expect(distanceMiles(baltimore, baltimore)).toBe(0);
  });
});

describe("query string", () => {
  it("reads valid values", () => {
    expect(
      parseDirectoryQuery({ q: " clinic ", sort: "near", page: "2", lat: "39.29", lng: "-76.61" }),
    ).toEqual({
      q: "clinic",
      category: "",
      sort: "near",
      page: 2,
      location: { lat: 39.29, lng: -76.61 },
    });
  });

  it("falls back to defaults for anything invalid", () => {
    expect(parseDirectoryQuery({ page: "abc", sort: "bogus", lat: "999", lng: "x" })).toEqual({
      q: "",
      category: "",
      sort: "daily",
      page: 1,
      location: null,
    });
    // Distance sorts without a location use the daily order.
    expect(parseDirectoryQuery({ sort: "far" }).sort).toBe("daily");
    expect(parseDirectoryQuery({ page: "0" }).page).toBe(1);
    expect(parseDirectoryQuery({ q: ["first", "second"] }).q).toBe("first");
  });
});
