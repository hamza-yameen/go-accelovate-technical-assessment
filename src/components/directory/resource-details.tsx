"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import type { ResourceDetails } from "@/server/directory/resources";

// The last answer from the server, for which resource. Anything else means "still loading".
type Loaded = { id: string; data?: ResourceDetails; failed?: boolean };

// "Read more" drawer. Loads every answer for one resource only when it's opened.
export function ResourceDetailsSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    fetch(`/api/public/resources/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: ResourceDetails) => setLoaded({ id, data }))
      .catch((error: Error) => {
        if (error.name !== "AbortError") setLoaded({ id, failed: true });
      });
    return () => controller.abort();
  }, [id, attempt]);

  const current = loaded?.id === id ? loaded : null;
  const state:
    { status: "loading" } | { status: "error" } | { status: "ready"; data: ResourceDetails } =
    current?.data
      ? { status: "ready", data: current.data }
      : current?.failed
        ? { status: "error" }
        : { status: "loading" };

  const retry = () => {
    setLoaded(null);
    setAttempt((n) => n + 1);
  };

  return (
    <Sheet open={id !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-lg">
        <SheetHeader className="border-b">
          <SheetTitle className="pr-8 text-lg">
            {state.status === "ready" ? state.data.name : "Resource details"}
          </SheetTitle>
          <SheetDescription>Everything this practice told us, by section.</SheetDescription>
        </SheetHeader>

        <div className="space-y-6 p-4" aria-busy={state.status === "loading"}>
          {state.status === "loading" && (
            <div className="space-y-3" role="status">
              <span className="sr-only">Loading details…</span>
              <Skeleton className="aspect-[5/3] w-full" />
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          )}

          {state.status === "error" && (
            <div role="alert" className="space-y-3 rounded-lg bg-destructive/5 p-4 text-sm">
              <p>We couldn&apos;t load the details. This resource may no longer be listed.</p>
              <Button variant="outline" className="min-h-11" onClick={retry}>
                Try again
              </Button>
            </div>
          )}

          {state.status === "ready" && (
            <>
              <Image
                src={state.data.imageUrl}
                alt=""
                width={400}
                height={240}
                unoptimized
                className="aspect-[5/3] w-full rounded-lg bg-muted object-cover"
              />
              {state.data.sections.map((section, i) => (
                <section key={i} className="space-y-2">
                  {section.title && <h3 className="font-semibold">{section.title}</h3>}
                  <dl className="divide-y rounded-lg border">
                    {section.items.map((item, j) => (
                      <div
                        key={j}
                        className="grid gap-1 p-3 text-sm sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-3"
                      >
                        <dt className="text-muted-foreground">{item.label}</dt>
                        <dd className="break-words whitespace-pre-line">
                          {item.imageUrl ? (
                            <a
                              href={item.imageUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="underline underline-offset-4"
                            >
                              View photo
                            </a>
                          ) : (
                            (item.value ?? (
                              <span className="text-muted-foreground italic">Not provided</span>
                            ))
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
