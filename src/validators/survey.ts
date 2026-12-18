import { z } from "zod";
import { canHaveRole, DISPLAY_ROLES, FIELD_TYPES, IMAGE_RULES } from "@/config/field-types";
import { FieldType } from "@/generated/prisma/enums";
import type { FieldRules } from "@/types/survey";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || null);

const isRegex = (value: string) => {
  try {
    new RegExp(value);
    return true;
  } catch {
    return false;
  }
};

const rulesSchema = z.object({
  minLength: z.number().int().min(0).optional(),
  maxLength: z.number().int().min(1).optional(),
  maxWords: z.number().int().min(1).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  pattern: z
    .string()
    .max(500)
    .refine(isRegex, "The pattern is not a valid regular expression.")
    .optional(),
  patternMessage: z.string().trim().max(200).optional(),
});

type Rules = z.infer<typeof rulesSchema>;

// Keeps only the rules that apply to the type. Image rules are fixed.
function cleanRules(type: FieldType, rules?: Rules | null): FieldRules | null {
  if (type === "IMAGE") return IMAGE_RULES;
  if (!rules) return null;

  const kept: FieldRules = Object.fromEntries(
    (FIELD_TYPES[type].rules ?? []).filter((r) => rules[r] !== undefined).map((r) => [r, rules[r]]),
  );
  if (kept.pattern && rules.patternMessage) kept.patternMessage = rules.patternMessage;
  return Object.keys(kept).length > 0 ? kept : null;
}

const fieldSchema = z
  .object({
    key: z
      .string()
      .max(60)
      .regex(/^[a-z][a-zA-Z0-9]*$/, "Field keys must be camelCase, e.g. practiceName."),
    label: z.string().trim().min(1, "Every field needs a label.").max(500),
    helperText: optionalText(1000),
    placeholder: optionalText(200),
    type: z.enum(FieldType),
    required: z.boolean(),
    allowOther: z.boolean(),
    allowNa: z.boolean(),
    validation: rulesSchema.nullish(),
    options: z
      .array(
        z.object({
          label: z.string().trim().min(1, "Options can't be empty.").max(200),
          value: z.string().trim().min(1).max(100),
        }),
      )
      .max(200),
    displayRole: z.enum(DISPLAY_ROLES.map((r) => r.value)).nullish(),
  })
  // Drop settings that don't apply to the field's type, so the stored field is always clean.
  .transform((field) => {
    const info = FIELD_TYPES[field.type];
    const isHeading = field.type === "SECTION_HEADING";
    const isTerms = field.type === "TERMS";

    return {
      ...field,
      placeholder: info.hasPlaceholder ? field.placeholder : null,
      required: isTerms || (!isHeading && field.required),
      allowOther: Boolean(info.hasOptions) && field.allowOther,
      allowNa: !isHeading && !isTerms && field.type !== "IMAGE" && field.allowNa,
      options: info.hasOptions ? field.options : [],
      validation: cleanRules(field.type, field.validation),
      displayRole: field.displayRole ?? null,
    };
  });

export const surveyDraftSchema = z
  .object({
    title: z.string().trim().min(1, "Give the survey a title.").max(200),
    intro: optionalText(5000),
    closingMessage: optionalText(2000),
    termsText: optionalText(10000),
    fields: z.array(fieldSchema).max(200),
  })
  .superRefine((survey, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    const keys = new Set<string>();
    const usedRoles = new Map<string, string>();

    for (const field of survey.fields) {
      const name = `"${field.label}"`;

      if (keys.has(field.key)) fail(`Two fields use the key "${field.key}". Keys must be unique.`);
      keys.add(field.key);

      if (FIELD_TYPES[field.type].hasOptions) {
        if (field.options.length === 0) fail(`${name} needs at least one option.`);
        const values = field.options.map((o) => o.value);
        if (new Set(values).size !== values.length)
          fail(`${name} has two options with the same value.`);
      }

      const rules = field.validation;
      if (
        rules?.minLength !== undefined &&
        rules.maxLength !== undefined &&
        rules.minLength > rules.maxLength
      ) {
        fail(`${name}: minimum length is more than the maximum.`);
      }
      if (rules?.min !== undefined && rules.max !== undefined && rules.min > rules.max) {
        fail(`${name}: minimum is more than the maximum.`);
      }

      const role = field.displayRole;
      if (!role) continue;
      const roleInfo = DISPLAY_ROLES.find((r) => r.value === role);
      if (!canHaveRole(field.type, role)) {
        fail(`${name} can't be shown on the card as "${roleInfo?.label}".`);
      } else if (!roleInfo?.many && usedRoles.has(role)) {
        fail(
          `${name} and "${usedRoles.get(role)}" are both set as "${roleInfo?.label}". Pick one.`,
        );
      }
      usedRoles.set(role, field.label);
    }

    if (survey.fields.filter((f) => f.type === "IMAGE").length > 1) {
      fail("A survey can have only one image upload field.");
    }
    if (survey.fields.some((f) => f.type === "TERMS") && !survey.termsText) {
      fail("The survey has a terms field, so add the terms text.");
    }
  });

export type SurveyDraftInput = z.input<typeof surveyDraftSchema>;
export type SurveyFieldInput = SurveyDraftInput["fields"][number];
