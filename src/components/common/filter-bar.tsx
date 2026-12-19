"use client";

import { LoaderCircleIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type FormEvent,
} from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// A GET form for list filters. Dropdowns and dates apply as soon as they change, search
// applies after a short pause in typing, and Clear resets everything. Changing a filter
// always goes back to page 1. Without JavaScript it still works through the Apply button.
const noop = () => () => {};

export function FilterBar({
  action,
  active,
  className,
  children,
}: {
  action: string; // the page's path, e.g. "/admin/resources"
  active: boolean; // whether any filter is set, to show Clear
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pending, startTransition] = useTransition();
  // false on the server and in the first render, true once JavaScript is running.
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  // While the new URL loads, Clear follows what was just applied instead of the old props.
  const [applied, setApplied] = useState(active);
  const showClear = pending ? applied : active;

  useEffect(() => () => clearTimeout(typing.current), []);

  const apply = () => {
    clearTimeout(typing.current);
    const form = formRef.current;
    if (!form) return;
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(form)) {
      if (typeof value === "string" && value.trim()) params.set(key, value.trim());
    }
    setApplied(params.size > 0);
    startTransition(() =>
      router.replace(params.size ? `${action}?${params}` : action, { scroll: false }),
    );
  };

  const onChange = (event: FormEvent<HTMLFormElement>) => {
    const field = event.target as HTMLInputElement;
    if (field.type === "search" || field.type === "text") {
      clearTimeout(typing.current);
      typing.current = setTimeout(apply, 400);
    } else {
      apply();
    }
  };

  const clear = () => {
    for (const field of Array.from(formRef.current?.elements ?? [])) {
      if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) field.value = "";
    }
    apply();
  };

  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={(event) => {
        event.preventDefault();
        apply();
      }}
      onInput={onChange}
      aria-busy={pending}
      className={cn(
        "grid gap-3 rounded-xl border bg-muted/30 p-3 transition-opacity sm:p-4",
        pending && "opacity-80",
        className,
      )}
    >
      {children}
      <div className="flex items-end gap-2">
        {!hydrated && (
          <Button type="submit" className="min-h-11 flex-1">
            Apply
          </Button>
        )}
        {showClear && (
          <Button type="button" variant="outline" className="min-h-11 flex-1" onClick={clear}>
            <XIcon aria-hidden />
            Clear
          </Button>
        )}
        <span aria-live="polite" className="flex min-h-11 items-center text-muted-foreground">
          {pending && (
            <>
              <LoaderCircleIcon className="size-4 animate-spin" aria-hidden />
              <span className="sr-only">Updating results</span>
            </>
          )}
        </span>
      </div>
    </form>
  );
}
