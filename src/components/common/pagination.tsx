import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SearchParams = Record<string, string | string[] | undefined>;

export function Pagination({
  page,
  pageSize,
  total,
  pathname,
  searchParams,
}: {
  page: number;
  pageSize: number;
  total: number;
  pathname: string;
  searchParams: SearchParams;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;

  const href = (target: number) => {
    const params = new URLSearchParams();
    // Keep the current filters/search in the link.
    for (const [key, value] of Object.entries(searchParams)) {
      if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
      else if (value !== undefined) params.append(key, value);
    }
    params.set("page", String(target));
    return `${pathname}?${params}`;
  };
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  const link = cn(buttonVariants({ variant: "outline" }), "min-h-11 min-w-11 md:min-h-9");
  const disabled = cn(link, "pointer-events-none opacity-50");

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 text-sm"
    >
      <p className="text-muted-foreground" aria-live="polite">
        Showing {first}–{last} of {total}
      </p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link href={href(page - 1)} className={link} rel="prev">
            <ChevronLeftIcon aria-hidden /> Previous
          </Link>
        ) : (
          <span className={disabled} aria-disabled="true">
            <ChevronLeftIcon aria-hidden /> Previous
          </span>
        )}
        <span className="px-2 tabular-nums">
          Page {page} of {totalPages}
        </span>
        {page < totalPages ? (
          <Link href={href(page + 1)} className={link} rel="next">
            Next <ChevronRightIcon aria-hidden />
          </Link>
        ) : (
          <span className={disabled} aria-disabled="true">
            Next <ChevronRightIcon aria-hidden />
          </span>
        )}
      </div>
    </nav>
  );
}
