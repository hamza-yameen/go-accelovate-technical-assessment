import { describe, expect, it } from "vitest";
import {
  answerLabels,
  buildResourceFields,
  responseTitle,
} from "@/server/services/resource-display";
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
    expect(
      buildResourceFields(surveyFields, cardMapping, {
        specialty: { value: ["cardiology-heart"] },
        additionalInfo: { na: true },
      }).displayData.description,
    ).toBe("Cardiology (Heart)");
    expect(displayData.address).toBe("1 Pier Rd, Baltimore, Maryland, 21202");
    expect(displayData.website).toBe("N/A");
    expect(displayData.hours).toBe("Monday – Friday, 8:30 AM – 5:00 PM");
    expect(displayData.image).toBeNull();
    expect(searchText).toContain("primary care");
    expect(searchText).toContain("baltimore");
  });

  it("formats single answers for the response detail page", () => {
    const field = (key: string) => surveyFields.find((f) => f.key === key)!;
    expect(answerLabels(field("state"), { value: "MD" })).toEqual(["Maryland"]);
    expect(answerLabels(field("hoursEndTime"), { value: "17:05" })).toEqual(["5:05 PM"]);
    expect(answerLabels(field("specialty"), { value: [], other: "Travel" })).toEqual(["Travel"]);
    expect(answerLabels(field("website"), { na: true })).toEqual(["N/A"]);
    expect(answerLabels(field("terms"), { value: true })).toEqual(["Agreed"]);
    expect(answerLabels(field("city"), undefined)).toEqual([]);
  });

  it("names a response so an admin can recognise it", () => {
    // The card title answer when the survey maps one.
    expect(
      responseTitle(surveyFields, { practiceName: { value: "Harbor Clinic" } }, cardMapping),
    ).toBe("Harbor Clinic");
    // No title mapping: the first answered question, using the option label.
    expect(responseTitle(surveyFields, { state: { value: "MD" } }, {})).toBe("Maryland");
    // Nothing answered.
    expect(responseTitle(surveyFields, {}, {})).toBe("Untitled response");
  });
});
