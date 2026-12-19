import "server-only";
import { prisma } from "@/server/db/prisma-client";
import { CATEGORY_EVENT, type DateRange } from "@/validators/dashboard";

export async function categoryUsage(range: DateRange) {
  const [categories, counts] = await Promise.all([
    prisma.category.findMany({ select: { name: true } }),
    prisma.analyticsEvent.groupBy({
      by: ["category"],
      where: { name: CATEGORY_EVENT, createdAt: { gte: range.from, lt: range.to } },
      _count: { _all: true },
    }),
  ]);
  const byName = new Map(counts.map((c) => [c.category, c._count._all]));
  return categories
    .map((c) => ({ category: c.name, count: byName.get(c.name) ?? 0 }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
}
