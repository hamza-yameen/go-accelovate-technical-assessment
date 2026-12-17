import type { Answers, CardMapping, DisplayData, SnapshotField } from "@/types/survey";

// No "server-only" import: the seed script runs this outside Next.js.

function formatTime(value: string): string {
  const [h, m] = value.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

// Turns approved answers into the Resource columns the directory reads.
export function buildResourceFields(
  fields: SnapshotField[],
  mapping: CardMapping,
  answers: Answers,
) {
  const byKey = new Map(fields.map((f) => [f.key, f]));

  const labels = (key: string): string[] => {
    const answer = answers[key];
    const field = byKey.get(key);
    if (!answer || !field) return [];
    if (answer.na) return ["N/A"];
    const values = Array.isArray(answer.value) ? answer.value : [answer.value];
    const out = values
      .filter((v): v is string => typeof v === "string" && v.trim() !== "")
      .map((v) => {
        if (field.type === "TIME") return formatTime(v);
        return field.options.find((o) => o.value === v)?.label ?? v;
      });
    if (answer.other) out.push(answer.other);
    return out;
  };
  const text = (key: string, sep = ", ") => labels(key).join(sep) || null;
  const join = (keys: string[], sep: string) =>
    keys
      .map((k) => text(k))
      .filter(Boolean)
      .join(sep) || null;

  const { startDay, endDay, startTime, endTime } = mapping.hours;
  const days = join([startDay, endDay], " – ");
  const times = join([startTime, endTime], " – ");

  const displayData: DisplayData = {
    title: text(mapping.title) ?? text(mapping.subtitle) ?? "Untitled",
    subtitle: text(mapping.subtitle),
    categories: labels(mapping.category),
    description: join(mapping.description, ". "),
    address: join(mapping.address, ", "),
    phone: text(mapping.phone),
    website: text(mapping.website),
    hours: [days, times].filter(Boolean).join(", ") || null,
    ageRange: text(mapping.ageRange),
    waitTime: text(mapping.waitTime),
    image: text(mapping.image),
  };

  // Brief 4.1: search covers name, category and address.
  const searchText = [
    displayData.title,
    displayData.subtitle,
    ...displayData.categories,
    displayData.address,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return { name: displayData.title, searchText, displayData };
}
