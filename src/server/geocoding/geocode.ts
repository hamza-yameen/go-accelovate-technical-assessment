import "server-only";

const BASE_URL = process.env.GEOCODER_URL || "https://nominatim.openstreetmap.org";
const USER_AGENT = process.env.GEOCODER_USER_AGENT || "resource-directory/1.0";

export async function geocode(address: string) {
  try {
    const url = new URL("/search", BASE_URL);
    url.searchParams.set("q", address);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");

    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      // Nominatim often takes 2–4 s and sometimes more, so 5 s was too tight.
      signal: AbortSignal.timeout(10000),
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
