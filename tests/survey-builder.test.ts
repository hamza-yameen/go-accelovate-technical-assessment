import { describe, expect, it } from "vitest";
import { mappingFromFields, roleForField } from "@/lib/card-mapping";
import { sameJson } from "@/lib/survey-snapshot";
import { surveyDraftSchema, type SurveyFieldInput } from "@/validators/survey";
import { cardMapping, survey, surveyFields } from "../prisma/seed/data/survey";

// The seeded Appendix A survey, as the builder would send it.
const seedDraft = {
  ...survey,
  fields: surveyFields.map((f) => ({
    ...f,
    validation: f.validation as SurveyFieldInput["validation"],
    displayRole: roleForField(cardMapping, f.key),
  })),
};

const field = (extra: Partial<SurveyFieldInput>): SurveyFieldInput => ({
  key: "name",
  label: "Name",
  type: "SHORT_TEXT",
  required: false,
  allowOther: false,
  allowNa: false,
  options: [],
  ...extra,
});

const errorFor = (fields: SurveyFieldInput[], termsText?: string) => {
  const result = surveyDraftSchema.safeParse({ title: "Test", termsText, fields });
  return result.success ? null : result.error.issues[0].message;
};

describe("survey builder", () => {
  it("accepts the seeded survey and rebuilds the same card mapping", () => {
    const parsed = surveyDraftSchema.parse(seedDraft);
    expect(mappingFromFields(parsed.fields)).toEqual(cardMapping);
  });

  it("drops settings that don't fit the field type", () => {
    const parsed = surveyDraftSchema.parse({
      title: "Test",
      termsText: "Be nice.",
      fields: [
        field({
          options: [{ label: "A", value: "a" }],
          allowOther: true,
          validation: { maxWords: 5 },
        }),
        field({ key: "terms", type: "TERMS", required: false, allowNa: true }),
      ],
    });
    expect(parsed.fields[0]).toMatchObject({ options: [], allowOther: false, validation: null });
    expect(parsed.fields[1]).toMatchObject({ required: true, allowNa: false });
  });

  it("rejects broken builder input", () => {
    expect(errorFor([field({}), field({ label: "Again" })])).toMatch(/key "name"/);
    expect(errorFor([field({ type: "RADIO" })])).toMatch(/at least one option/);
    expect(errorFor([field({ key: "Bad key" })])).toMatch(/camelCase/);
    expect(errorFor([field({ validation: { pattern: "(" } })])).toMatch(/regular expression/);
    expect(errorFor([field({ validation: { minLength: 9, maxLength: 3 } })])).toMatch(/minimum/);
    expect(errorFor([field({ displayRole: "image" })])).toMatch(/can't be shown/);
    expect(
      errorFor([field({ displayRole: "title" }), field({ key: "other", displayRole: "title" })]),
    ).toMatch(/both set as "Card title"/);
    expect(errorFor([field({ key: "terms", type: "TERMS" })])).toMatch(/terms text/);
  });

  it("lets several fields share description and address, in form order", () => {
    const parsed = surveyDraftSchema.parse({
      title: "Test",
      fields: [
        field({ key: "street", displayRole: "address" }),
        field({ key: "city", displayRole: "address" }),
      ],
    });
    expect(mappingFromFields(parsed.fields)).toEqual({ address: ["street", "city"] });
  });

  it("compares snapshots regardless of key order", () => {
    expect(sameJson([{ a: 1, b: { c: [1, 2] } }], [{ b: { c: [1, 2] }, a: 1 }])).toBe(true);
    expect(sameJson([{ a: 1 }], [{ a: 2 }])).toBe(false);
    expect(sameJson([{ a: 1 }, { a: 2 }], [{ a: 2 }, { a: 1 }])).toBe(false); // field order matters
  });
});
