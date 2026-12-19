"use client";

import { LocateFixedIcon, SearchIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { trackCategory } from "@/lib/analytics";
import type { Sort } from "@/validators/directory";

type Location = { lat: number; lng: number } | null;

const LOCATION_ERRORS: Record<number, string> = {
  1: "Location is turned off for this site, so results aren't sorted by distance. You can allow it in your browser settings. Search and filters still work.",
  2: "We couldn't find your location right now. Try again, or keep browsing without it.",
  3: "Finding your location took too long. Try again, or keep browsing without it.",
};

// One form holds search, category and sort, so it also works as a plain GET form without
// JavaScript. With JavaScript, changes update the URL and the server sends the new page.
export function DirectoryControls({
  q,
  category,
  sort,
  location,
  categories,
}: {
  q: string;
  category: string;
  sort: Sort;
  location: Location;
  categories: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string>();

  // Every change starts again from page 1.
  const go = (values: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(values)) {
      if (value !== undefined && value !== "") params.set(key, String(value));
    }
    if (params.get("sort") === "daily") params.delete("sort");
    startTransition(() => router.push(params.size ? `/?${params}` : "/", { scroll: false }));
  };

  const current = { q, category, sort, lat: location?.lat, lng: location?.lng };
  const searchRef = useRef<HTMLInputElement>(null);
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Search as you type, once typing pauses. Enter and the Search button still work at once.
  const searchSoon = (value: string) => {
    clearTimeout(typing.current);
    typing.current = setTimeout(() => go({ ...current, q: value.trim() }), 400);
  };
  const filtered = Boolean(q || category || sort !== "daily" || location);

  const clearAll = () => {
    clearTimeout(typing.current);
    if (searchRef.current) searchRef.current.value = "";
    setLocationError(undefined);
    go({});
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearTimeout(typing.current);
    const form = new FormData(event.currentTarget);
    go({
      ...current,
      q: String(form.get("q") ?? "").trim(),
      category: String(form.get("category") ?? ""),
      sort: String(form.get("sort") ?? ""),
    });
  };

  const chooseCategory = (id: string) => {
    const name = categories.find((c) => c.id === id)?.name;
    if (name) trackCategory(name, "filter");
    go({ ...current, category: id });
  };

  const findMe = () => {
    setLocationError(undefined);
    if (!("geolocation" in navigator)) {
      setLocationError("Your browser can't share a location. Search and filters still work.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        // About 100 m precision: enough to sort by distance, and not an exact address in the URL.
        const round = (n: number) => Math.round(n * 1000) / 1000;
        go({ ...current, lat: round(coords.latitude), lng: round(coords.longitude), sort: "near" });
      },
      (error) => {
        setLocating(false);
        setLocationError(LOCATION_ERRORS[error.code] ?? LOCATION_ERRORS[2]);
      },
      { timeout: 10_000, maximumAge: 5 * 60_000 },
    );
  };

  return (
    <div className="space-y-3">
      <form
        action="/"
        onSubmit={submit}
        role="search"
        className="grid gap-3 rounded-xl border bg-muted/30 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
      >
        <div className="space-y-2 sm:col-span-2 lg:col-span-1">
          <Label htmlFor="q">Search</Label>
          <div className="flex gap-2">
            <Input
              ref={searchRef}
              id="q"
              name="q"
              onChange={(e) => searchSoon(e.target.value)}
              type="search"
              defaultValue={q}
              placeholder="Name, category or address"
              className="h-11 bg-background"
            />
            <Button type="submit" className="h-11" aria-label="Search">
              <SearchIcon aria-hidden />
              <span className="hidden sm:inline">Search</span>
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <NativeSelect
            id="category"
            name="category"
            value={category}
            onChange={(e) => chooseCategory(e.target.value)}
            className="w-full [&_select]:h-11 [&_select]:bg-background"
          >
            <NativeSelectOption value="">All categories</NativeSelectOption>
            {categories.map((c) => (
              <NativeSelectOption key={c.id} value={c.id}>
                {c.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>

        <div className="space-y-2">
          <Label htmlFor="sort">Sort by</Label>
          <NativeSelect
            id="sort"
            name="sort"
            value={sort}
            onChange={(e) => go({ ...current, sort: e.target.value })}
            className="w-full [&_select]:h-11 [&_select]:bg-background"
          >
            <NativeSelectOption value="daily">
              Today&apos;s order (shuffled daily)
            </NativeSelectOption>
            <NativeSelectOption value="az">Name A–Z</NativeSelectOption>
            <NativeSelectOption value="za">Name Z–A</NativeSelectOption>
            {location && <NativeSelectOption value="near">Nearest first</NativeSelectOption>}
            {location && <NativeSelectOption value="far">Farthest first</NativeSelectOption>}
          </NativeSelect>
        </div>

        <div className="flex items-end">
          {location ? (
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full bg-background"
              onClick={() => go({ ...current, lat: undefined, lng: undefined, sort: "daily" })}
            >
              <XIcon aria-hidden /> Clear location
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full bg-background"
              disabled={locating}
              onClick={findMe}
            >
              <LocateFixedIcon aria-hidden /> {locating ? "Finding you…" : "My location"}
            </Button>
          )}
        </div>
        {location && <input type="hidden" name="lat" value={location.lat} />}
        {location && <input type="hidden" name="lng" value={location.lng} />}
      </form>

      <div aria-live="polite" className="space-y-2 text-sm">
        {locationError && (
          <p className="rounded-lg bg-amber-500/10 p-3 text-amber-900 dark:text-amber-200">
            {locationError}
          </p>
        )}
        {location && (
          <p className="text-muted-foreground">
            Showing distance from your location.{" "}
            {sort === "near" ? "Nearest first." : sort === "far" ? "Farthest first." : ""}
          </p>
        )}
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
          <p className="text-muted-foreground">{pending ? "Updating results…" : ""}</p>
          {filtered && (
            <Button type="button" variant="ghost" className="min-h-11" onClick={clearAll}>
              <XIcon aria-hidden /> Clear all filters
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
