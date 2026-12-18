import type { Answers, CardMapping, DisplayRole } from "@/types/survey";

// The builder edits a role per field; the database keeps one mapping per survey.

export function roleForField(mapping: CardMapping, key: string): DisplayRole | null {
  for (const [role, value] of Object.entries(mapping)) {
    if (value === key || (Array.isArray(value) && value.includes(key))) return role as DisplayRole;
  }
  return null;
}

export function mappingFromFields(fields: { key: string; displayRole?: DisplayRole | null }[]) {
  const mapping: CardMapping = {};
  for (const { key, displayRole: role } of fields) {
    if (!role) continue;
    if (role === "description" || role === "address") (mapping[role] ??= []).push(key);
    else mapping[role] = key;
  }
  return mapping;
}

// A short name for a response in lists: the answer behind the card title, or its fallback.
export function responseName(answers: Answers, mapping: CardMapping) {
  for (const key of [mapping.title, mapping.subtitle]) {
    const value = key ? answers[key]?.value : undefined;
    if (typeof value === "string" && value.trim()) return value;
  }
  return "Untitled response";
}
