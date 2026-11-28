"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/app/i18n/context";
import ApodApp from "./ApodApp";
import ApsidesApp from "./ApsidesApp";
import EclipsesApp from "./EclipsesApp";
import { Icon } from "./icons";
import LocationPicker, { type Location } from "./LocationPicker";
import { readStoredLocation, storeLocation } from "./location-storage";
import MoonPhasesApp from "./MoonPhasesApp";
import NightSkyApp from "./NightSkyApp";
import SunApp from "./SunApp";
import TransitsApp from "./TransitsApp";
import WeatherApp from "./WeatherApp";

type Tab =
  | "apod"
  | "weather"
  | "eclipses"
  | "moon"
  | "sun"
  | "apsides"
  | "night"
  | "transits";

type Group = "tonight" | "sunMoon";

/**
 * Tools grouped by when they are used: what to look at tonight, then the Sun
 * and Moon calendar, apsides included (the Moon's perigee and apogee, the
 * Earth's perihelion and aphelion).
 */
const GROUPS: { id: Group; tabs: Tab[] }[] = [
  { id: "tonight", tabs: ["apod", "weather", "night"] },
  { id: "sunMoon", tabs: ["sun", "moon", "eclipses", "transits", "apsides"] },
];

/** Tabs that compute nothing from the location. */
const LOCATION_FREE = new Set<Tab>(["apod", "apsides"]);

export default function SkyApp() {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>("apod");
  const [location, setLocation] = useState<Location | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // The saved location lives in localStorage, read after mount like the locale.
  useEffect(() => {
    const stored = readStoredLocation();
    if (stored !== null) setLocation(stored);
  }, []);

  const handleLocationChange = useCallback((next: Location) => {
    setLocation(next);
    storeLocation(next);
  }, []);

  function selectTab(next: Tab) {
    setTab(next);
    setMenuOpen(false);
  }

  const locationFree = LOCATION_FREE.has(tab);

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-10">
      {/* Mobile bar: location and a button unfolding the tools */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <LocationPicker
          variant="chip"
          location={location}
          onLocationChange={handleLocationChange}
          muted={locationFree}
        />
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="sky-navigation"
          className="flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-white/14 bg-white/6 px-3 py-2 text-sm text-white transition hover:border-white/25"
        >
          <Icon name={menuOpen ? "close" : "menu"} />
          {t.tabs.menu}
          <span className="max-w-32 truncate text-white/45">
            · {t.tabs[tab]}
          </span>
        </button>
      </div>

      <aside
        className={`${menuOpen ? "flex" : "hidden"} flex-col gap-6 rounded-2xl border border-white/10 bg-[#0f0f1c] p-3 lg:sticky lg:top-6 lg:flex lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0`}
      >
        <div className="hidden lg:block">
          <LocationPicker
            variant="card"
            location={location}
            onLocationChange={handleLocationChange}
            muted={locationFree}
          />
        </div>

        <div
          id="sky-navigation"
          role="tablist"
          aria-orientation="vertical"
          aria-label={t.tabs.label}
          className="flex flex-col gap-5"
        >
          {GROUPS.map((group) => (
            <div key={group.id} className="flex flex-col gap-0.5">
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-widest text-white/30">
                {t.tabs.groups[group.id]}
              </p>
              {group.tabs.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`tab-${id}`}
                  aria-selected={tab === id}
                  aria-controls={`panel-${id}`}
                  onClick={() => selectTab(id)}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition ${
                    tab === id
                      ? "bg-indigo-400/14 text-white shadow-[inset_2px_0_0_var(--color-indigo-400)]"
                      : "text-white/60 hover:bg-white/6 hover:text-white"
                  }`}
                >
                  <Icon
                    name={id}
                    className={`h-4 w-4 ${tab === id ? "text-indigo-400" : ""}`}
                  />
                  {t.tabs[id]}
                </button>
              ))}
            </div>
          ))}
        </div>
      </aside>

      <div className="flex min-w-0 flex-col gap-4">
        {locationFree && location !== null && (
          <p className="text-xs text-white/35">
            {t.location.notUsed(t.tabs[tab])}
          </p>
        )}
        <div
          role="tabpanel"
          id={`panel-${tab}`}
          aria-labelledby={`tab-${tab}`}
          key={tab}
        >
          {tab === "apod" && <ApodApp />}
          {tab === "weather" && <WeatherApp location={location} />}
          {tab === "eclipses" && <EclipsesApp location={location} />}
          {tab === "moon" && <MoonPhasesApp location={location} />}
          {tab === "sun" && <SunApp location={location} />}
          {tab === "apsides" && <ApsidesApp />}
          {tab === "night" && <NightSkyApp location={location} />}
          {tab === "transits" && <TransitsApp location={location} />}
        </div>
      </div>
    </div>
  );
}
