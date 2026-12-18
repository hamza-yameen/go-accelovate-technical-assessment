import { describe, expect, it } from "vitest";
import { rateLimit } from "@/server/security/rate-limit";
import { detectImageType } from "@/server/storage/image-type";
import type { FormField } from "@/types/survey";
import { answerError, answersSchema, fieldErrors, imageFileError } from "@/validators/answers";
import { surveyFields } from "../prisma/seed/data/survey";

const fields = surveyFields as FormField[];
const schema = answersSchema(fields);

// A complete, valid answer set for the seeded survey.
const valid = {
  practiceName: { value: "  Harbor Clinic  " },
  providerName: { value: "Dr. Ada Vale" },
  providerGender: { na: true },
  category: { value: ["primary-care"] },
  specialty: { value: [], other: "Travel Medicine" },
  streetAddress: { value: "1 Pier Rd" },
  city: { value: "Baltimore" },
  state: { value: "MD" },
  zipCode: { value: "21202" },
  phone: { value: "(555) 555-0100" },
  website: { na: true },
  hoursStartDay: { value: "Monday" },
  hoursEndDay: { value: "Friday" },
  hoursStartTime: { value: "08:30" },
  hoursEndTime: { value: "17:00" },
  timeZone: { value: "America/New_York" },
  ageRange: { value: ["adults"] },
  acceptingNewPatients: { value: "yes" },
  newPatientAvailability: { value: "same-week" },
  sameDayAppointments: { value: "no" },
  onlineScheduling: { value: "yes" },
  insurance: { value: ["medicare"] },
  languages: { value: ["english"] },
  services: { value: ["telehealth"] },
  additionalInfo: { value: "We are open late on Thursdays." },
  terms: { value: true },
};

const errorsFor = (answers: object) => {
  const result = schema.safeParse(answers);
  return result.success ? {} : fieldErrors(result.error);
};

describe("survey answers", () => {
  it("accepts a valid submission and stores it trimmed", () => {
    const answers = schema.parse(valid);
    expect(answers.practiceName).toEqual({ value: "Harbor Clinic" });
    expect(answers.specialty).toEqual({ other: "Travel Medicine" });
    expect(answers.website).toEqual({ na: true });
  });

  it("rejects missing, malformed and unknown answers", () => {
    const errors = errorsFor({
      ...valid,
      practiceName: { value: " " },
      zipCode: { value: "ABC" },
      state: { value: "XX" },
      category: { value: ["not-a-category"] },
      providerGender: { other: "" },
      hoursStartTime: { value: "25:00" },
      additionalInfo: { value: "word ".repeat(251) },
      terms: { value: false },
      timeZone: { na: true },
      hacked: { value: "x" },
    });
    expect(errors).toMatchObject({
      practiceName: "This field is required.",
      zipCode: expect.stringMatching(/ZIP/),
      state: "Choose one of the listed options.",
      category: "Choose from the listed options.",
      providerGender: "Please specify your other answer.",
      hoursStartTime: "Choose a time.",
      additionalInfo: "Use at most 250 words.",
      terms: "Please agree to the terms to continue.",
      timeZone: expect.stringMatching(/N\/A/),
      hacked: "Unknown question.",
    });
  });

  it("rejects answers with the wrong shape", () => {
    expect(errorsFor({ ...valid, city: { value: ["Baltimore"] } }).city).toBeDefined();
    expect(errorsFor({ ...valid, city: { value: "Baltimore", extra: 1 } }).city).toBeDefined();
    expect(schema.safeParse("not an object").success).toBe(false);
  });

  it("checks image type and size", () => {
    expect(imageFileError({ type: "image/png", size: 10 })).toBeNull();
    expect(imageFileError({ type: "image/gif", size: 10 })).toMatch(/PNG, JPG or WEBP/);
    expect(imageFileError({ type: "image/png", size: 3 * 1024 * 1024 })).toMatch(/2 MB/);
  });

  it("accepts only an uploaded image's name as the image answer", () => {
    const image = fields.find((f) => f.type === "IMAGE")!;
    const key = "1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed.png";
    expect(answerError(image, { value: key })).toBeNull();
    expect(answerError(image, { value: "../secret.png" })).toMatch(/upload the image again/);
    expect(answerError({ ...image, required: true }, undefined)).toMatch(/upload an image/);
    expect(answerError({ ...image, required: false }, undefined)).toBeNull();
  });

  it("detects the real image type from the file's bytes", () => {
    const bytes = (...b: number[]) => new Uint8Array([...b, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(detectImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("png");
    expect(detectImageType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("jpg");
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
    expect(detectImageType(webp)).toBe("webp");
    expect(detectImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });

  it("rate limits per key and opens again after the window", () => {
    const t = 1_000_000;
    expect(rateLimit("ip-1", 2, 60_000, t)).toBe(true);
    expect(rateLimit("ip-1", 2, 60_000, t)).toBe(true);
    expect(rateLimit("ip-1", 2, 60_000, t)).toBe(false);
    expect(rateLimit("ip-2", 2, 60_000, t)).toBe(true);
    expect(rateLimit("ip-1", 2, 60_000, t + 60_000)).toBe(true);
  });
});
