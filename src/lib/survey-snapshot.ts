import type { FieldOption, SurveyField } from "@/generated/prisma/client";
import type { SnapshotField } from "@/types/survey";

type FieldWithOptions = SurveyField & { options: FieldOption[] };

// The frozen copy of the fields that publishing stores in SurveyVersion.fields.
export function toSnapshot(fields: FieldWithOptions[]): SnapshotField[] {
  return fields.map((f) => ({
    key: f.key,
    label: f.label,
    helperText: f.helperText,
    placeholder: f.placeholder,
    type: f.type,
    required: f.required,
    order: f.order,
    validation: f.validation,
    allowOther: f.allowOther,
    allowNa: f.allowNa,
    options: f.options.map((o) => ({ label: o.label, value: o.value, order: o.order })),
  }));
}

// Postgres stores JSON with its own key order, so compare with keys sorted.
export function sameJson(a: unknown, b: unknown) {
  const sorted = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(sorted);
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value)
          .sort(([x], [y]) => x.localeCompare(y))
          .map(([k, v]) => [k, sorted(v)]),
      );
    }
    return value;
  };
  return JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
}
