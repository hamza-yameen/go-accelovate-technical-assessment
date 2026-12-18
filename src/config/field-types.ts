import { FieldType } from "@/generated/prisma/enums";
import type { DisplayRole, FieldRules } from "@/types/survey";

export type Rule = "minLength" | "maxLength" | "maxWords" | "min" | "max" | "pattern";

type FieldTypeInfo = {
  label: string;
  hasOptions?: boolean;
  hasPlaceholder?: boolean;
  rules?: Rule[];
};

export const FIELD_TYPES: Record<FieldType, FieldTypeInfo> = {
  [FieldType.SHORT_TEXT]: {
    label: "Short text",
    hasPlaceholder: true,
    rules: ["minLength", "maxLength", "pattern"],
  },
  [FieldType.LONG_TEXT]: { label: "Long text", hasPlaceholder: true, rules: ["maxWords"] },
  [FieldType.NUMBER]: { label: "Number", hasPlaceholder: true, rules: ["min", "max"] },
  [FieldType.EMAIL]: { label: "Email", hasPlaceholder: true },
  [FieldType.PHONE]: { label: "Phone", hasPlaceholder: true, rules: ["pattern"] },
  [FieldType.URL]: { label: "URL", hasPlaceholder: true },
  [FieldType.SELECT]: { label: "Dropdown", hasOptions: true },
  [FieldType.RADIO]: { label: "Radio buttons", hasOptions: true },
  [FieldType.MULTI_SELECT]: { label: "Checkboxes", hasOptions: true },
  [FieldType.TIME]: { label: "Time" },
  [FieldType.DAY_OF_WEEK]: { label: "Day of week" },
  [FieldType.IMAGE]: { label: "Image upload" },
  [FieldType.SECTION_HEADING]: { label: "Section heading" },
  [FieldType.TERMS]: { label: "Terms acknowledgement" },
};

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// Fixed by the brief, so admins can't change them.
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const IMAGE_RULES: FieldRules = { accept: IMAGE_TYPES, maxBytes: IMAGE_MAX_BYTES };

// What each field can feed on the home-page card. Description and address take several fields.
export const DISPLAY_ROLES: { value: DisplayRole; label: string; many?: boolean }[] = [
  { value: "title", label: "Card title" },
  { value: "subtitle", label: "Subtitle (title fallback)" },
  { value: "category", label: "Category badge" },
  { value: "description", label: "Description", many: true },
  { value: "address", label: "Address", many: true },
  { value: "phone", label: "Phone" },
  { value: "website", label: "Website" },
  { value: "hoursStartDay", label: "Hours: start day" },
  { value: "hoursEndDay", label: "Hours: end day" },
  { value: "hoursStartTime", label: "Hours: start time" },
  { value: "hoursEndTime", label: "Hours: end time" },
  { value: "timeZone", label: "Hours: time zone" },
  { value: "ageRange", label: "Age range" },
  { value: "waitTime", label: "Average wait" },
  { value: "image", label: "Image" },
];

export function canHaveRole(type: FieldType, role: DisplayRole) {
  if (type === "SECTION_HEADING" || type === "TERMS") return false;
  // The card shows an image only from an image field, and an image field only as the image.
  return (role === "image") === (type === "IMAGE");
}
