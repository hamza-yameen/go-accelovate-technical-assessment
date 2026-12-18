import type {
  Answer,
  Answers,
  CardMapping,
  DisplayData,
  FormField,
  SnapshotField,
} from "@/types/survey";

// No "server-only" import: the seed script runs this outside Next.js.

function formatTime(value: string): string {
  const [h, m] = value.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

// One answer as readable text: option labels instead of values, "Other" text, N/A, 12-hour times.
export function answerLabels(
  field: Pick<FormField, "type" | "options">,
  answer: Answer | undefined,
): string[] {
  if (!answer) return [];
  if (answer.na) return ["N/A"];
  if (answer.value === true) return ["Agreed"];
  const values = Array.isArray(answer.value) ? answer.value : [answer.value];
  const out = values
    .filter((v): v is string => typeof v === "string" && v.trim() !== "")
    .map((v) => {
      if (field.type === "TIME") return formatTime(v);
      return field.options.find((o) => o.value === v)?.label ?? v;
    });
  if (answer.other) out.push(answer.other);
  return out;
}

// A short name for a response in the admin: the card title answer, then the subtitle,
// then the first question that was answered. Uses labels, not raw option values.
export function responseTitle(
  fields: Pick<FormField, "key" | "type" | "options">[],
  answers: Answers,
  mapping: CardMapping,
) {
  const questions = fields.filter(
    (f) => f.type !== "SECTION_HEADING" && f.type !== "TERMS" && f.type !== "IMAGE",
  );
  const keys = [mapping.title, mapping.subtitle, ...questions.map((f) => f.key)];

  for (const key of keys) {
    const field = fields.find((f) => f.key === key);
    if (!field) continue;
    const text = answerLabels(field, answers[field.key]).join(", ");
    if (text && text !== "N/A") return text.length > 80 ? `${text.slice(0, 80)}…` : text;
  }
  return "Untitled response";
}

export function buildResourceFields(
  fields: SnapshotField[],
  mapping: CardMapping,
  answers: Answers,
) {
  const byKey = new Map(fields.map((f) => [f.key, f]));

  const labels = (key?: string): string[] => {
    const field = key ? byKey.get(key) : undefined;
    return field ? answerLabels(field, answers[field.key]) : [];
  };

  const text = (key?: string, sep = ", ") => labels(key).join(sep) || null;

  const join = (keys: (string | undefined)[] = [], sep: string) =>
    keys
      .map((k) => text(k))
      .filter((part) => part && part !== "N/A")
      .join(sep) || null;


  const days = join([mapping.hoursStartDay, mapping.hoursEndDay], " – ");

  const times = join([mapping.hoursStartTime, mapping.hoursEndTime], " – ");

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


export function categoryLinks(names: string[]) {
  return names.map((name) => ({
    category: { connectOrCreate: { where: { name }, create: { name } } },
  }));
}
