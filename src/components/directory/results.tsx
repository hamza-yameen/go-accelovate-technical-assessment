"use client";

import { LayoutGridIcon, ListIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DirectoryItem } from "@/server/directory/resources";
import { ResourceCard } from "./resource-card";
import { ResourceDetailsSheet } from "./resource-details";

export const VIEW_COOKIE = "directory-view";

// A cookie, so the server renders the chosen view on the next visit without a flash.
function rememberView(view: "grid" | "list") {
  document.cookie = `${VIEW_COOKIE}=${view}; path=/; max-age=31536000; samesite=lax`;
}

export function Results({
  items,
  initialView,
  summary,
}: {
  items: DirectoryItem[];
  initialView: "grid" | "list";
  summary: string;
}) {
  const [view, setView] = useState(initialView);
  const [openId, setOpenId] = useState<string | null>(null);

  const chooseView = (next: "grid" | "list") => {
    setView(next);
    rememberView(next);
  };

  return (
    <section aria-labelledby="results-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="results-heading" className="text-sm text-muted-foreground" aria-live="polite">
          {summary}
        </h2>
        <div className="flex gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Layout">
          {(["grid", "list"] as const).map((v) => (
            <Button
              key={v}
              variant="ghost"
              aria-pressed={view === v}
              onClick={() => chooseView(v)}
              className={cn("min-h-11 md:min-h-8", view === v && "bg-background shadow-sm")}
            >
              {v === "grid" ? <LayoutGridIcon aria-hidden /> : <ListIcon aria-hidden />}
              {v === "grid" ? "Cards" : "List"}
            </Button>
          ))}
        </div>
      </div>

      <ul
        className={cn(
          "grid gap-4",
          view === "grid" ? "sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" : "grid-cols-1",
        )}
      >
        {items.map((item) => (
          <li key={item.id} className="flex">
            <ResourceCard item={item} view={view} onReadMore={() => setOpenId(item.id)} />
          </li>
        ))}
      </ul>

      <ResourceDetailsSheet id={openId} onClose={() => setOpenId(null)} />
    </section>
  );
}
