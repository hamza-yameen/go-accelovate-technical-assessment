import "server-only";
import { createHash } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { dailySeed, distanceMiles, openStatus, provided } from "@/lib/directory";
import { prisma } from "@/server/db/prisma-client";
import { answerLabels } from "@/server/services/resource-display";
import type { Answers, CardMapping, DisplayData, FormField } from "@/types/survey";
import type { DirectoryQuery, Sort } from "@/validators/directory";

// Everything the public site reads about resources is in this file.
// Every query here only looks at active resources.

export const PAGE_SIZE = 10;
const DEFAULT_IMAGE = "/images/default-resource.svg";

export type DirectoryItem = DisplayData & {
  id: string;
  imageUrl: string;
  distance: number | null; // miles, only when the visitor shared a location
  status: "open" | "closed" | null;
};

type SortItem = { id: string; name: string; distance: number | null; hash: string };

export function imageUrl(key: string | null | undefined) {
  if (!key || key === "N/A") return DEFAULT_IMAGE;
  return `/api/files/${key}`;
}

function md5(text: string) {
  return createHash("md5").update(text).digest("hex");
}

// Resources without a distance always go to the end of the list.
function compareDistance(a: SortItem, b: SortItem, nearestFirst: boolean) {
  if (a.distance === null && b.distance === null) return 0;
  if (a.distance === null) return 1;
  if (b.distance === null) return -1;
  return nearestFirst ? a.distance - b.distance : b.distance - a.distance;
}

function sortResources(list: SortItem[], sort: Sort) {
  list.sort((a, b) => {
    let result = 0;
    if (sort === "az") result = a.name.localeCompare(b.name, "en", { sensitivity: "base" });
    if (sort === "za") result = b.name.localeCompare(a.name, "en", { sensitivity: "base" });
    if (sort === "near") result = compareDistance(a, b, true);
    if (sort === "far") result = compareDistance(a, b, false);
    if (sort === "daily") result = a.hash < b.hash ? -1 : a.hash > b.hash ? 1 : 0;

    if (result === 0) result = a.id < b.id ? -1 : 1;
    return result;
  });
}

export async function listResources(query: DirectoryQuery, now = new Date()) {
  const { q, category, sort, page, location } = query;

  const where: Prisma.ResourceWhereInput = { isActive: true };
  if (q) {
    const text = q.toLowerCase().replace(/[\\%_]/g, "\\$&");
    where.searchText = { contains: text };
  }
  if (category) {
    where.categories = { some: { categoryId: category } };
  }

  const matches = await prisma.resource.findMany({
    where,
    select: { id: true, name: true, latitude: true, longitude: true },
  });

  // 2. Sort
  // Daily order: hashing the id together with today's date gives every resource a
  // random-looking position that stays the same all day and changes tomorrow.
  const seed = dailySeed(now);
  const list: SortItem[] = matches.map((resource) => {
    let distance = null;
    if (location && resource.latitude !== null && resource.longitude !== null) {
      distance = distanceMiles(location, { lat: resource.latitude, lng: resource.longitude });
    }
    return { id: resource.id, name: resource.name, distance, hash: md5(resource.id + seed) };
  });

  sortResources(list, sort);

  // 3. Page
  const start = (page - 1) * PAGE_SIZE;
  const pageList = list.slice(start, start + PAGE_SIZE);

  // 4. Load the full data for this page only
  const rows = await prisma.resource.findMany({
    where: { id: { in: pageList.map((item) => item.id) } },
    select: {
      id: true,
      name: true,
      displayData: true,
      sourceResponse: { select: { answers: true, survey: { select: { cardMapping: true } } } },
    },
  });

  // 5. Build the cards, in the sorted order
  const items: DirectoryItem[] = [];
  for (const item of pageList) {
    const row = rows.find((r) => r.id === item.id);
    if (!row) continue; // deleted while we were loading

    const card = row.displayData as DisplayData;
    const answers = row.sourceResponse.answers as Answers;
    const mapping = (row.sourceResponse.survey.cardMapping ?? {}) as CardMapping;
    const answer = (key?: string) => (key ? answers[key]?.value : undefined);

    // "Open now" uses the raw answers, e.g. "Monday", "08:30", "America/New_York".
    const status = openStatus(
      {
        startDay: answer(mapping.hoursStartDay),
        endDay: answer(mapping.hoursEndDay),
        opens: answer(mapping.hoursStartTime),
        closes: answer(mapping.hoursEndTime),
        timeZone: answer(mapping.timeZone),
      },
      now,
    );

    items.push({
      ...card,
      id: row.id,
      title: row.name,
      imageUrl: imageUrl(card.image),
      distance: item.distance,
      status,
    });
  }

  return { items, total: list.length, page, pageSize: PAGE_SIZE };
}

// Categories for the filter. Only ones that have at least one active resource.
export function listCategories() {
  return prisma.category.findMany({
    where: { resources: { some: { resource: { isActive: true } } } },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

export type ResourceDetails = {
  id: string;
  name: string;
  imageUrl: string;
  sections: {
    title: string | null;
    items: { label: string; value: string | null; imageUrl?: string }[]; // null = Not provided
  }[];
};

// "Read more": every answer, grouped under the survey's section headings.
// Uses the survey version the practice answered, so later survey edits don't change it,
// and a question an admin adds later shows up without a code change.
export async function getResourceDetails(id: string): Promise<ResourceDetails | null> {
  const resource = await prisma.resource.findFirst({
    where: { id, isActive: true },
    select: {
      id: true,
      name: true,
      displayData: true,
      sourceResponse: { select: { answers: true, version: { select: { fields: true } } } },
    },
  });
  if (!resource) return null;

  const answers = resource.sourceResponse.answers as Answers;
  const fields = resource.sourceResponse.version.fields as FormField[];
  const sections: ResourceDetails["sections"] = [];

  for (const field of fields) {
    if (field.type === "SECTION_HEADING") {
      sections.push({ title: field.label, items: [] });
      continue;
    }
    // The "I agree to the terms" tick isn't information about the practice.
    if (field.type === "TERMS") continue;

    // Fields before the first heading go into a section without a title.
    if (sections.length === 0) {
      sections.push({ title: null, items: [] });
    }

    const answer = answers[field.key];
    let value: string | null = answerLabels(field, answer).join(", ");
    let photo: string | undefined;

    if (field.type === "IMAGE") {
      value = null;
      if (typeof answer?.value === "string") {
        value = "Photo";
        photo = imageUrl(answer.value);
      }
    }

    // Empty and N/A answers both show as "Not provided".
    if (!provided(value)) value = null;

    const currentSection = sections[sections.length - 1];
    currentSection.items.push({ label: field.label, value, imageUrl: photo });
  }

  return {
    id: resource.id,
    name: resource.name,
    imageUrl: imageUrl((resource.displayData as DisplayData).image),
    sections: sections.filter((section) => section.items.length > 0),
  };
}
