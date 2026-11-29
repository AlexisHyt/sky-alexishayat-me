/**
 * Line icons for the navigation, drawn on a 24×24 grid with the current text
 * colour. They replace emoji, which every system draws its own way.
 */

import type { ReactNode } from "react";

export type IconName =
  | "apod"
  | "weather"
  | "eclipses"
  | "moon"
  | "sun"
  | "apsides"
  | "night"
  | "transits"
  | "voyage"
  | "pin"
  | "locate"
  | "search"
  | "recent"
  | "chevron"
  | "menu"
  | "close"
  | "expand"
  | "shrink";

const PATHS: Record<IconName, ReactNode> = {
  apod: (
    <>
      <rect x="3" y="6" width="18" height="14" rx="3" />
      <path d="M8.5 6 10 3.8h4L15.5 6" />
      <circle cx="12" cy="13" r="3.6" />
    </>
  ),
  weather: (
    <path d="M7 18h10a4 4 0 0 0 .4-8A5.5 5.5 0 0 0 6.8 11 3.5 3.5 0 0 0 7 18Z" />
  ),
  eclipses: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle
        cx="14.5"
        cy="10.5"
        r="6.5"
        fill="currentColor"
        fillOpacity={0.9}
        stroke="none"
      />
    </>
  ),
  moon: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" stroke="none" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
    </>
  ),
  apsides: (
    <>
      <ellipse cx="12" cy="12" rx="9.5" ry="5.5" />
      <circle cx="8" cy="12" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="21.5" cy="12" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  night: (
    <>
      <path d="M12 3.5 13.6 9l5.4 1.6-5.4 1.6L12 17.7l-1.6-5.5L5 10.6 10.4 9Z" />
      <path d="M18.5 15.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7Z" />
    </>
  ),
  transits: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="9" cy="10" r="1.6" fill="currentColor" stroke="none" />
      <path d="M4.8 8.5 19 15" strokeDasharray="1.5 2.2" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.4" />
    </>
  ),
  locate: (
    <>
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" />
      <path d="M12 2.5V6M12 18v3.5M2.5 12H6M18 12h3.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  recent: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  voyage: (
    <>
      <circle cx="5.5" cy="17.5" r="2.5" />
      <path d="M9 15.2c2.6-1.6 5.3-3.8 7.6-6.4" strokeDasharray="1.6 2.4" />
      <circle cx="18.5" cy="6.5" r="1.5" />
    </>
  ),
  chevron: <path d="m7 10 5 5 5-5" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M7 7l10 10M17 7 7 17" />,
  expand: <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />,
  shrink: <path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" />,
};

export function Icon({
  name,
  className = "h-4 w-4",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {PATHS[name]}
    </svg>
  );
}
