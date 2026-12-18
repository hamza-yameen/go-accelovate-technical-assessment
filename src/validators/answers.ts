import { z } from "zod";
import { DAYS, IMAGE_MAX_BYTES, IMAGE_TYPES } from "@/config/field-types";
import type { Answer, Answers, FormField } from "@/types/survey";

// Used by the public form and by the server, built from the same field definitions.

const answerShape = z.strictObject({
  value: z
    .union([z.string().max(10_000), z.array(z.string().max(200)).max(100), z.boolean()])
    .optional(),
  other: z.string().max(500).optional(),
  na: z.literal(true).optional(),
});

// The name an uploaded image gets in storage: a random UUID plus the real file type.
export const IMAGE_KEY = /^[0-9a-f-]{36}\.(png|jpg|webp)$/;

export function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

const isEmail = (text: string) => z.email().safeParse(text).success;
const isWebUrl = (text: string) => z.url({ protocol: /^https?$/ }).safeParse(text).success;

// What's wrong with one answer, or null if it's fine.
export function answerError(field: FormField, answer: Answer | undefined): string | null {
  const { type, required } = field;
  const rules = field.validation ?? {};

  if (answer?.na) return field.allowNa ? null : "N/A isn't an option for this question.";
  if (answer?.other !== undefined && !field.allowOther) return "This question has no Other option.";

  if (type === "TERMS") {
    return answer?.value === true ? null : "Please agree to the terms to continue.";
  }

  if (type === "MULTI_SELECT") {
    const values = answer?.value ?? [];
    const allowed = field.options.map((o) => o.value);
    if (!Array.isArray(values) || values.some((v) => !allowed.includes(v))) {
      return "Choose from the listed options.";
    }
    if (answer?.other !== undefined && !answer.other.trim())
      return "Please specify your other answer.";
    if (values.length === 0 && answer?.other === undefined) {
      return required ? "Choose at least one option." : null;
    }
    return null;
  }

  if (answer?.value !== undefined && typeof answer.value !== "string")
    return "Enter a valid answer.";
  const text = typeof answer?.value === "string" ? answer.value.trim() : "";

  if (type === "SELECT" || type === "RADIO" || type === "DAY_OF_WEEK") {
    if (answer?.other !== undefined) {
      return answer.other.trim() ? null : "Please specify your other answer.";
    }
    if (!text) return required ? "Choose an option." : null;
    const allowed = type === "DAY_OF_WEEK" ? DAYS : field.options.map((o) => o.value);
    return allowed.includes(text) ? null : "Choose one of the listed options.";
  }

  if (type === "IMAGE") {
    if (!text) return required ? "Please upload an image." : null;
    return IMAGE_KEY.test(text) ? null : "Please upload the image again.";
  }

  if (!text) return required ? "This field is required." : null;

  if (rules.minLength && text.length < rules.minLength) {
    return `Enter at least ${rules.minLength} characters.`;
  }
  if (rules.maxLength && text.length > rules.maxLength) {
    return `Use at most ${rules.maxLength} characters.`;
  }
  if (rules.maxWords && countWords(text) > rules.maxWords) {
    return `Use at most ${rules.maxWords} words.`;
  }
  if (rules.pattern && !new RegExp(rules.pattern).test(text)) {
    return rules.patternMessage || "Check the format of this answer.";
  }

  if (type === "EMAIL" && !isEmail(text)) return "Enter a valid email address.";
  if (type === "URL" && !isWebUrl(text)) return "Enter a full web address, starting with https://";
  if (type === "TIME" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(text)) return "Choose a time.";
  if (type === "NUMBER") {
    const n = Number(text);
    if (!Number.isFinite(n)) return "Enter a number.";
    if (rules.min !== undefined && n < rules.min) return `Enter ${rules.min} or more.`;
    if (rules.max !== undefined && n > rules.max) return `Enter ${rules.max} or less.`;
  }
  return null;
}

// Quick check in the browser before uploading. The server checks the real bytes again.
export function imageFileError(file: { size: number; type: string }) {
  if (!IMAGE_TYPES.includes(file.type)) return "Upload a PNG, JPG or WEBP image.";
  if (file.size > IMAGE_MAX_BYTES) return "The image must be 2 MB or smaller.";
  return null;
}

// Validates every answer, rejects unknown keys, and returns the answers trimmed with empty ones dropped.
// An image answer is the name of a file already uploaded through /api/uploads.
export function answersSchema(fields: FormField[]) {
  const questions = fields.filter((f) => f.type !== "SECTION_HEADING");

  return z
    .record(z.string(), answerShape)
    .superRefine((answers, ctx) => {
      for (const key of Object.keys(answers)) {
        if (!questions.some((f) => f.key === key)) {
          ctx.addIssue({ code: "custom", path: [key], message: "Unknown question." });
        }
      }
      for (const field of questions) {
        const message = answerError(field, answers[field.key]);
        if (message) ctx.addIssue({ code: "custom", path: [field.key], message });
      }
    })
    .transform((answers) => {
      const clean: Answers = {};
      for (const { key } of questions) {
        const answer = answers[key];
        if (!answer) continue;
        if (answer.na) {
          clean[key] = { na: true };
          continue;
        }
        const value = typeof answer.value === "string" ? answer.value.trim() : answer.value;
        const other = answer.other?.trim();
        const hasValue = Array.isArray(value) ? value.length > 0 : Boolean(value);
        if (hasValue || other) clean[key] = { ...(hasValue && { value }), ...(other && { other }) };
      }
      return clean;
    });
}

// First message per question, keyed by field key.
export function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    errors[key] ??= issue.message;
  }
  return errors;
}
