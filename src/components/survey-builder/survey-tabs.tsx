import Link from "next/link";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin/survey", label: "Surveys" },
  { href: "/admin/survey/responses", label: "Responses" },
];

// The Survey section has two parts: building surveys and reviewing what people sent.
export function SurveyTabs({ active }: { active: "/admin/survey" | "/admin/survey/responses" }) {
  return (
    <nav aria-label="Survey section" className="flex gap-1 border-b">
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.href === active ? "page" : undefined}
          className={cn(
            "-mb-px inline-flex min-h-11 items-center border-b-2 border-transparent px-3 text-sm font-medium text-muted-foreground hover:text-foreground",
            tab.href === active && "border-primary text-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
