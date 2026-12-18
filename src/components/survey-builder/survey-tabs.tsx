import Link from "next/link";
import { Suspense } from "react";
import { cn } from "@/lib/utils";
import { prisma } from "@/server/db/prisma-client";

type Active = "/admin/survey" | "/admin/survey/responses";
type Counts = { surveys: number; responses: number };

export function SurveyTabs({ active }: { active: Active }) {
  return (
    <Suspense fallback={<Tabs active={active} />}>
      <TabsWithCounts active={active} />
    </Suspense>
  );
}

async function TabsWithCounts({ active }: { active: Active }) {
  const [surveys, responses] = await Promise.all([
    prisma.survey.count({ where: { archivedAt: null } }),
    prisma.surveyResponse.count(),
  ]);
  return <Tabs active={active} counts={{ surveys, responses }} />;
}

function Tabs({ active, counts }: { active: Active; counts?: Counts }) {
  const tabs = [
    { href: "/admin/survey", label: "Surveys", count: counts?.surveys },
    { href: "/admin/survey/responses", label: "Responses", count: counts?.responses },
  ];

  return (
    <nav aria-label="Survey section" className="flex gap-1 border-b">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.href === active ? "page" : undefined}
          className={cn(
            "-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 border-transparent px-3 text-sm font-medium text-muted-foreground hover:text-foreground",
            tab.href === active && "border-primary text-foreground",
          )}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs tabular-nums">
              {tab.count}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
