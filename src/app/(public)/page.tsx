import { SearchXIcon } from "lucide-react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { Pagination } from "@/components/common/pagination";
import { DirectoryControls } from "@/components/directory/directory-controls";
import { Results, VIEW_COOKIE } from "@/components/directory/results";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { listCategories, listResources } from "@/server/directory/resources";
import { parseDirectoryQuery } from "@/validators/directory";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-[clamp(1rem,4vw,2rem)] py-[clamp(1.5rem,4vw,2.5rem)]">
      <div className="max-w-2xl space-y-2">
        <h1 className="text-[clamp(1.625rem,1.2rem+1.8vw,2.5rem)] font-semibold tracking-tight text-balance">
          Find local care
        </h1>
        <p className="text-muted-foreground">
          Practices and services near you. Search by name, category or address, or share your
          location to see what&apos;s closest.
        </p>
      </div>
      <Suspense fallback={<DirectorySkeleton />}>
        <Directory searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// Reads the URL on every request: search, filters, sort, location and paging all run on the
// server, and only active resources are ever returned.
async function Directory({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  // The daily order and "Open now" depend on the current time, so wait for the real request.
  await connection();
  const query = parseDirectoryQuery(await searchParams);
  const [result, categories, cookieStore] = await Promise.all([
    listResources(query),
    listCategories(),
    cookies(),
  ]);
  const view = cookieStore.get(VIEW_COOKIE)?.value === "list" ? "list" : "grid";
  const first = (result.page - 1) * result.pageSize + 1;
  const last = first + result.items.length - 1;
  const filtered = Boolean(query.q || query.category);

  return (
    <div className="space-y-6">
      <DirectoryControls
        q={query.q}
        category={query.category}
        sort={query.sort}
        location={query.location}
        categories={categories}
      />

      {result.items.length === 0 ? (
        <EmptyState
          icon={SearchXIcon}
          title={filtered ? "No resources match your search" : "No resources listed yet"}
          description={
            filtered
              ? "Try fewer words, another category, or clear the search."
              : "Check back soon. New practices are added as they are reviewed."
          }
          action={
            filtered && (
              <Link
                href="/"
                className={buttonVariants({ variant: "outline", className: "min-h-11" })}
              >
                Clear search
              </Link>
            )
          }
        />
      ) : (
        <>
          <Results
            key={`${query.q}|${query.category}|${query.sort}|${query.page}`}
            items={result.items}
            initialView={view}
            summary={`Showing ${first}–${last} of ${result.total} ${result.total === 1 ? "resource" : "resources"}`}
          />
          <Pagination
            page={result.page}
            pageSize={result.pageSize}
            total={result.total}
            pathname="/"
            searchParams={await searchParams}
          />
        </>
      )}
    </div>
  );
}

function DirectorySkeleton() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading resources…</span>
      <Skeleton className="h-28 w-full rounded-xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-96 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
