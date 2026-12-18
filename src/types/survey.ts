import type { FieldOption, SurveyField } from "@/generated/prisma/client";

// One field as frozen into SurveyVersion.fields.
export type SnapshotField = Omit<SurveyField, "id" | "surveyId"> & {
  options: Omit<FieldOption, "id" | "fieldId">[];
};

// A field as the public form renders it (a snapshot field without its order).
export type FormField = Omit<SnapshotField, "order" | "validation" | "options"> & {
  validation?: FieldRules | null;
  options: { label: string; value: string }[];
};

// SurveyResponse.answers is Record<fieldKey, Answer>.
// value: text, option value, option values (multi-select) or true (terms checkbox).
export type Answer = { value?: string | string[] | boolean; other?: string; na?: true };
export type Answers = Record<string, Answer>;

// Survey.cardMapping: which field keys feed each part of a home-page card.
// Every key is optional; description and address join several fields in form order.
export type CardMapping = {
  title?: string;
  subtitle?: string; // also the title fallback
  category?: string;
  description?: string[];
  address?: string[];
  phone?: string;
  website?: string;
  hoursStartDay?: string;
  hoursEndDay?: string;
  hoursStartTime?: string;
  hoursEndTime?: string;
  timeZone?: string; // with the hours, decides "Open now" / "Closed"
  ageRange?: string;
  waitTime?: string;
  image?: string;
};

export type DisplayRole = keyof CardMapping;

// SurveyField.validation
export type FieldRules = {
  minLength?: number;
  maxLength?: number;
  maxWords?: number;
  min?: number;
  max?: number;
  pattern?: string;
  patternMessage?: string;
  accept?: string[];
  maxBytes?: number;
};

// Resource.displayData: card-ready text, resolved from the answers.
export type DisplayData = {
  title: string;
  subtitle: string | null;
  categories: string[];
  description: string | null;
  address: string | null;
  phone: string | null;
  website: string | null;
  hours: string | null;
  ageRange: string | null;
  waitTime: string | null;
  image: string | null; // storage key; null = default image
};
