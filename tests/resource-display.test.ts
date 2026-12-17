import { describe, expect, it } from "vitest";
import { buildResourceFields } from "@/server/services/resource-display";
import { cardMapping, surveyFields } from "../prisma/seed/data/survey";

describe("buildResourceFields", () => {
  it("resolves option labels, times, N/A and Other into card text", () => {
    const { name, searchText, displayData } = buildResourceFields(surveyFields, cardMapping, {
      practiceName: { value: "Harbor Clinic" },
      providerName: { value: "Dr. Ada Vale" },
      category: { value: ["primary-care", "urgent-care"] },
      specialty: { value: ["cardiology-heart"], other: "Travel Medicine" },
      streetAddress: { value: "1 Pier Rd" },
      city: { value: "Baltimore" },
      state: { value: "MD" },
      zipCode: { value: "21202" },
      website: { na: true },
      hoursStartDay: { value: "Monday" },
      hoursEndDay: { value: "Friday" },
      hoursStartTime: { value: "08:30" },
      hoursEndTime: { value: "17:00" },
    });

    expect(name).toBe("Harbor Clinic");
    expect(displayData.categories).toEqual(["Primary Care", "Urgent Care"]);
    expect(displayData.description).toBe("Cardiology (Heart), Travel Medicine");
    expect(displayData.address).toBe("1 Pier Rd, Baltimore, Maryland, 21202");
    expect(displayData.website).toBe("N/A");
    expect(displayData.hours).toBe("Monday – Friday, 8:30 AM – 5:00 PM");
    expect(displayData.image).toBeNull();
    expect(searchText).toContain("primary care");
    expect(searchText).toContain("baltimore");
  });
});
