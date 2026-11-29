export type Tab =
  | "apod"
  | "weather"
  | "eclipses"
  | "moon"
  | "sun"
  | "apsides"
  | "night"
  | "transits"
  | "voyage";

/** The route serving each tool, one `app/<segment>/page.tsx` per tab. */
export const TAB_HREFS: Record<Tab, string> = {
  apod: "/apod",
  weather: "/weather",
  night: "/night-sky",
  sun: "/sun",
  moon: "/moon",
  eclipses: "/eclipses",
  transits: "/transits",
  apsides: "/apsides",
  voyage: "/voyage",
};

type Group = "tonight" | "sunMoon" | "scale";

/**
 * Tools grouped by when they are used: what to look at tonight, then the Sun
 * and Moon calendar, apsides included (the Moon's perigee and apogee, the
 * Earth's perihelion and aphelion), and the sense of scale last.
 */
export const GROUPS: { id: Group; tabs: Tab[] }[] = [
  { id: "tonight", tabs: ["apod", "weather", "night"] },
  { id: "sunMoon", tabs: ["sun", "moon", "eclipses", "transits", "apsides"] },
  { id: "scale", tabs: ["voyage"] },
];

/** Tabs that compute nothing from the location. */
export const LOCATION_FREE = new Set<Tab>(["apod", "apsides", "voyage"]);

export function tabFromPathname(pathname: string): Tab | null {
  const entry = Object.entries(TAB_HREFS).find(
    ([, href]) => pathname === href || pathname.startsWith(`${href}/`),
  );
  return entry ? (entry[0] as Tab) : null;
}
