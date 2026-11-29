/**
 * The visitor's chosen location and the last few they picked, kept in
 * `localStorage`. Like the locale, it is read only after mount, so server and
 * first client paint never disagree.
 */

import type { Location } from "./LocationPicker";

const CURRENT_KEY = "sky.location";
const RECENT_KEY = "sky.recentLocations";

/** How many past places the picker offers back. */
const MAX_RECENT = 4;

function isLocation(value: unknown): value is Location {
  if (typeof value !== "object" || value === null) return false;
  const { lat, lng, label, detail } = value as Record<string, unknown>;
  return (
    typeof lat === "number" &&
    Number.isFinite(lat) &&
    lat >= -90 &&
    lat <= 90 &&
    typeof lng === "number" &&
    Number.isFinite(lng) &&
    lng >= -180 &&
    lng <= 180 &&
    typeof label === "string" &&
    (detail === undefined || typeof detail === "string")
  );
}

function read(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    // Blocked storage or a corrupted value: behave as if nothing was saved.
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // A rejected write only costs persistence, not the choice itself.
  }
}

/** Two places within about a kilometre count as the same one. */
function samePlace(a: Location, b: Location): boolean {
  return Math.abs(a.lat - b.lat) < 0.01 && Math.abs(a.lng - b.lng) < 0.01;
}

export function readStoredLocation(): Location | null {
  const value = read(CURRENT_KEY);
  return isLocation(value) ? value : null;
}

export function readRecentLocations(): Location[] {
  const value = read(RECENT_KEY);
  return Array.isArray(value)
    ? value.filter(isLocation).slice(0, MAX_RECENT)
    : [];
}

/** Save the new location and move it to the front of the recent ones. */
export function storeLocation(location: Location) {
  write(CURRENT_KEY, location);
  const recent = readRecentLocations().filter(
    (other) => !samePlace(other, location),
  );
  write(RECENT_KEY, [location, ...recent].slice(0, MAX_RECENT));
}
