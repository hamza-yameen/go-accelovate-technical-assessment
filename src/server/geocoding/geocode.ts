import "server-only";

const BASE_URL = process.env.GEOCODER_URL || "https://nominatim.openstreetmap.org";
// Nominatim's usage policy requires an identifying User-Agent.
const USER_AGENT = process.env.GEOCODER_USER_AGENT || "resource-directory/1.0";

// Address -> coordinates with OpenStreetMap Nominatim. Returns null when the address can't be
// found or the service is down or slow; the caller decides what that means.
// shortcut: one request per approval and no cache; fine for manual approvals (Nominatim allows
// 1 request/second). Switch to a paid geocoder or a queue for bulk imports.
export async function geocode(address: string) {
  try {
    const url = new URL("/search", BASE_URL);
    url.searchParams.set("q", address);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");

    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      // 403 usually means the User-Agent has no real contact (see .env.example).
      console.warn(`Geocoding failed: HTTP ${response.status}`);
      return null;
    }

    const [hit] = (await response.json()) as { lat: string; lon: string }[];
    const latitude = Number(hit?.lat);
    const longitude = Number(hit?.lon);
    if (!hit || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    return { latitude, longitude };
  } catch (error) {
    console.warn("Geocoding failed:", (error as Error).name);
    return null;
  }
}
