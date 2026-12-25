export const NOMINATIM_SEARCH_URL =
  "https://nominatim.openstreetmap.org/search";
export const GEOCODE_USER_AGENT = "RootAndRepublicApp/1.0";

export type GeocodeResult = {
  lat: number;
  lng: number;
  displayName: string;
};

export type GeocodeLookup =
  | { ok: true; result: GeocodeResult }
  | { ok: false; error: string; status: number };

type NominatimHit = {
  lat?: string;
  lon?: string;
  display_name?: string;
};

export function normalizeGeocodeQuery(query: string): string {
  return query.trim().replace(/\s+/g, " ");
}

export async function geocodeQuery(
  query: string,
  fetchImpl: typeof fetch = fetch,
): Promise<GeocodeLookup> {
  const q = normalizeGeocodeQuery(query);
  if (q.length < 3) {
    return {
      ok: false,
      error: "Enter a street address or ZIP code to look up.",
      status: 400,
    };
  }
  if (q.length > 200) {
    return {
      ok: false,
      error: "That lookup is too long. Try a shorter address or ZIP code.",
      status: 400,
    };
  }

  const url = new URL(NOMINATIM_SEARCH_URL);
  url.searchParams.set("q", q);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  url.searchParams.set("addressdetails", "0");

  const requestInit: RequestInit = {
    headers: {
      Accept: "application/json",
      "User-Agent": GEOCODE_USER_AGENT,
    },
  };

  let response: Response | null = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      response = await fetchImpl(url, requestInit);
      break;
    } catch {
      if (attempt === 1) {
        return {
          ok: false,
          error: "Could not reach the map lookup service. Try again in a moment.",
          status: 502,
        };
      }
    }
  }

  if (!response) {
    return {
      ok: false,
      error: "Could not reach the map lookup service. Try again in a moment.",
      status: 502,
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      error: "Map lookup is unavailable right now. Try again in a moment.",
      status: 502,
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return {
      ok: false,
      error: "Map lookup returned an unreadable response.",
      status: 502,
    };
  }

  if (!Array.isArray(payload) || payload.length === 0) {
    return {
      ok: false,
      error: "No matching place found. Try a fuller street address or ZIP code.",
      status: 404,
    };
  }

  const hit = payload[0] as NominatimHit;
  const lat = Number(hit.lat);
  const lng = Number(hit.lon);
  const displayName =
    typeof hit.display_name === "string" ? hit.display_name.trim() : "";

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !displayName) {
    return {
      ok: false,
      error: "No matching place found. Try a fuller street address or ZIP code.",
      status: 404,
    };
  }

  return {
    ok: true,
    result: { lat, lng, displayName },
  };
}
