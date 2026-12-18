// Reads the home page's query string (also used by GET /api/public/resources).
// A missing or invalid value falls back to its default, so a hand-edited URL still shows
// results instead of an error.

export const SORTS = ["daily", "az", "za", "near", "far"] as const;
export type Sort = (typeof SORTS)[number];

export type DirectoryQuery = {
  q: string;
  category: string;
  sort: Sort;
  page: number;
  location: { lat: number; lng: number } | null;
};

type Params = Record<string, string | string[] | undefined>;

// A query value as text. "?q=a&q=b" gives an array; use the first one.
function read(params: Params, key: string) {
  const value = params[key];
  const text = Array.isArray(value) ? value[0] : value;
  return (text ?? "").trim();
}

export function parseDirectoryQuery(params: Params): DirectoryQuery {
  const q = read(params, "q").slice(0, 100);
  const category = read(params, "category").slice(0, 50);

  let page = Number(read(params, "page"));
  if (!Number.isInteger(page) || page < 1) page = 1;

  let location = null;
  const lat = Number(read(params, "lat"));
  const lng = Number(read(params, "lng"));
  const hasCoordinates = read(params, "lat") !== "" && read(params, "lng") !== "";
  if (hasCoordinates && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
    location = { lat, lng };
  }

  let sort = read(params, "sort") as Sort;
  if (!SORTS.includes(sort)) sort = "daily";
  // Distance sorts need a location. Without one, use the daily order.
  if (!location && (sort === "near" || sort === "far")) sort = "daily";

  return { q, category, sort, page, location };
}
