import type { FieldOption, SurveyField } from "@/generated/prisma/client";

// One field as frozen into SurveyVersion.fields.
export type SnapshotField = Omit<SurveyField, "id" | "surveyId"> & {
  options: Omit<FieldOption, "id" | "fieldId">[];
};

// SurveyResponse.answers is Record<fieldKey, Answer>.
// value: text, option value, option values (multi-select) or true (terms checkbox).
export type Answer = { value?: string | string[] | boolean; other?: string; na?: true };
export type Answers = Record<string, Answer>;

// Survey.cardMapping: which field keys feed each part of a home-page card.
export type CardMapping = {
  title: string;
  subtitle: string;
  category: string;
  description: string[];
  address: string[];
  phone: string;
  website: string;
  hours: { startDay: string; endDay: string; startTime: string; endTime: string };
  ageRange: string;
  waitTime: string;
  image: string;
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
