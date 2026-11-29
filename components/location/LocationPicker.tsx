"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useFormatters, useI18n } from "@/app/i18n/context";
import { Icon } from "@/components/ui/icons";
import { readRecentLocations } from "./location-storage";

export interface Location {
  lat: number;
  lng: number;
  /** City-level name: "Lyon" */
  label: string;
  /** Region and country, to tell apart places sharing a name */
  detail?: string;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    hamlet?: string;
    suburb?: string;
    county?: string;
    state_district?: string;
    state?: string;
    municipality?: string;
    country?: string;
  };
}

type Status =
  | null
  | "searchFailed"
  | "geoDenied"
  | "geoUnavailable"
  | "geoUnsupported";

interface Props {
  location: Location | null;
  onLocationChange: (location: Location) => void;
  /** A full card for the sidebar, or a compact chip for the mobile bar */
  variant: "card" | "chip";
  /** The current tab ignores the location: the trigger steps back */
  muted?: boolean;
}

/** Wait after the last keystroke before asking Nominatim, per its usage policy. */
const SEARCH_DEBOUNCE_MS = 350;

function extractCityLabel(result: NominatimResult): string {
  const address = result.address;
  return (
    address?.city ||
    address?.town ||
    address?.village ||
    address?.municipality ||
    address?.county ||
    address?.state_district ||
    address?.state ||
    address?.suburb ||
    address?.hamlet ||
    result.display_name.split(",")[0].trim()
  );
}

/** "Auvergne-Rhône-Alpes, France", without repeating the city's own name. */
function extractDetail(result: NominatimResult, label: string): string {
  const address = result.address;
  const parts = [
    address?.state ?? address?.state_district ?? address?.county,
    address?.country,
  ].filter((part): part is string => part !== undefined && part !== label);
  return [...new Set(parts)].join(", ");
}

function toLocation(result: NominatimResult): Location {
  const label = extractCityLabel(result);
  const detail = extractDetail(result, label);
  return {
    lat: Number.parseFloat(result.lat),
    lng: Number.parseFloat(result.lon),
    label,
    ...(detail === "" ? {} : { detail }),
  };
}

export default function LocationPicker({
  location,
  onLocationChange,
  variant,
  muted = false,
}: Props) {
  const { locale, t } = useI18n();
  const fmt = useFormatters();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Location[]>([]);
  const [recent, setRecent] = useState<Location[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [highlight, setHighlight] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  const isSearch = query.trim().length >= 2;
  const options = isSearch ? results : recent;

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    setQuery("");
    setResults([]);
    setHighlight(-1);
    requestRef.current?.abort();
    if (refocus) triggerRef.current?.focus();
  }, []);

  // Opening the panel: fresh recent places, focus in the search field.
  useEffect(() => {
    if (!open) return;
    setRecent(readRecentLocations());
    setStatus(null);
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) close(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open, close]);

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      requestRef.current?.abort();
    },
    [],
  );

  const search = useCallback(
    async (q: string) => {
      requestRef.current?.abort();
      if (q.trim().length < 2) {
        setResults([]);
        setSearching(false);
        return;
      }
      const controller = new AbortController();
      requestRef.current = controller;
      setSearching(true);
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5&accept-language=${locale}&addressdetails=1`;
        const res = await fetch(url, {
          headers: { "Accept-Language": locale },
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as NominatimResult[];
        // Nominatim lists a city, its district and its département as
        // separate hits that read identically once reduced to a name.
        const seen = new Set<string>();
        setResults(
          data.map(toLocation).filter((place) => {
            const key = `${place.label}|${place.detail ?? ""}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          }),
        );
        setStatus(null);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error(error);
        setResults([]);
        setStatus("searchFailed");
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    },
    [locale],
  );

  function handleQueryChange(value: string) {
    setQuery(value);
    setHighlight(-1);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(value), SEARCH_DEBOUNCE_MS);
  }

  function choose(next: Location) {
    onLocationChange(next);
    close(true);
  }

  function handleUseMyPosition() {
    if (!navigator.geolocation) {
      setStatus("geoUnsupported");
      return;
    }
    setStatus(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        let next: Location = {
          lat: latitude,
          lng: longitude,
          label: fmt.coordinates(latitude, longitude),
        };
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10&accept-language=${locale}&addressdetails=1`,
          );
          if (res.ok) {
            const named = toLocation((await res.json()) as NominatimResult);
            // Keep the device's own coordinates, more precise than the town's.
            next = { ...named, lat: latitude, lng: longitude };
          }
        } catch (error) {
          // The coordinates alone are enough to work with.
          console.error(error);
        }
        setLocating(false);
        choose(next);
      },
      (error) => {
        setLocating(false);
        setStatus(
          error.code === error.PERMISSION_DENIED
            ? "geoDenied"
            : "geoUnavailable",
        );
      },
      { timeout: 10000 },
    );
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      close(true);
    } else if (event.key === "ArrowDown" && options.length > 0) {
      event.preventDefault();
      setHighlight((h) => (h + 1) % options.length);
    } else if (event.key === "ArrowUp" && options.length > 0) {
      event.preventDefault();
      setHighlight((h) => (h - 1 + options.length) % options.length);
    } else if (event.key === "Enter" && options.length > 0) {
      event.preventDefault();
      choose(options[Math.max(highlight, 0)]);
    }
  }

  const panelId = `${id}-panel`;
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-option-${index}`;

  const statusMessage = status === null ? null : t.location[status];

  return (
    <div
      ref={containerRef}
      className={`relative min-w-0 transition-opacity ${muted && !open ? "opacity-45" : ""}`}
    >
      {variant === "card" ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => (open ? close(false) : setOpen(true))}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex w-full cursor-pointer flex-col gap-1.5 rounded-2xl border border-white/8 bg-white/3 p-4 text-left transition hover:border-white/15 hover:bg-white/5"
        >
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-white/40">
            <Icon name="pin" className="h-3.5 w-3.5 text-indigo-400" />
            {t.location.title}
          </span>
          {location ? (
            <>
              <span className="truncate text-base font-medium text-white">
                {location.label}
              </span>
              {location.detail && (
                <span className="truncate text-xs text-white/45">
                  {location.detail}
                </span>
              )}
              <span className="font-mono text-xs tabular-nums text-white/40">
                {fmt.coordinates(location.lat, location.lng)}
              </span>
              <span className="text-xs text-indigo-300">
                {t.location.change}
              </span>
            </>
          ) : (
            <span className="text-sm text-indigo-300">{t.location.choose}</span>
          )}
        </button>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => (open ? close(false) : setOpen(true))}
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={
            location ? `${t.location.change} (${location.label})` : undefined
          }
          className={`flex max-w-full cursor-pointer items-center gap-2 rounded-full border px-3 py-2 text-sm transition ${
            location
              ? "border-white/14 bg-white/6 text-white hover:border-white/25"
              : "border-dashed border-white/20 text-white/70 hover:border-white/35"
          }`}
        >
          <Icon name="pin" className="h-4 w-4 text-indigo-400" />
          <span className="truncate font-medium">
            {location ? location.label : t.location.choose}
          </span>
          <Icon name="chevron" className="h-3.5 w-3.5 text-white/40" />
        </button>
      )}

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={t.location.title}
          className="absolute left-0 top-full z-50 mt-2 flex w-[min(24rem,calc(100vw-2rem))] flex-col rounded-2xl border border-white/12 bg-[#0f0f1c] shadow-2xl shadow-black/60"
        >
          <div className="flex flex-col gap-1 border-b border-white/8 p-2.5">
            <div className="relative">
              <Icon
                name="search"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35"
              />
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-expanded={options.length > 0}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={
                  highlight >= 0 ? optionId(highlight) : undefined
                }
                aria-label={t.location.searchLabel}
                autoComplete="off"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t.location.placeholder}
                className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 pl-9 pr-9 text-sm text-white placeholder-white/40 outline-none transition focus:border-indigo-400/60 focus:bg-white/8"
              />
              {searching && (
                <span
                  aria-hidden="true"
                  className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin rounded-full border-2 border-white/15 border-t-white/60"
                />
              )}
            </div>
            <button
              type="button"
              onClick={handleUseMyPosition}
              disabled={locating}
              className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm text-indigo-300 transition hover:bg-indigo-400/10 disabled:cursor-wait disabled:opacity-60"
            >
              <Icon
                name="locate"
                className={`h-4 w-4 ${locating ? "animate-pulse" : ""}`}
              />
              {locating ? t.location.locating : t.location.useMyPosition}
            </button>
            {statusMessage && (
              <p role="alert" className="px-2.5 pb-1 text-xs text-red-300">
                {statusMessage}
              </p>
            )}
          </div>

          {!isSearch && recent.length > 0 && (
            <p className="px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-widest text-white/30">
              {t.location.recent}
            </p>
          )}
          {isSearch &&
            !searching &&
            results.length === 0 &&
            status === null && (
              <p className="px-4 py-3 text-sm text-white/45">
                {t.location.noResults(query.trim())}
              </p>
            )}
          {options.length > 0 && (
            <div id={listId} role="listbox" className="flex flex-col p-1">
              {options.map((option, index) => (
                <button
                  key={`${option.lat},${option.lng},${option.label}`}
                  id={optionId(index)}
                  role="option"
                  aria-selected={index === highlight}
                  type="button"
                  tabIndex={-1}
                  onClick={() => choose(option)}
                  onMouseEnter={() => setHighlight(index)}
                  className={`grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-xl px-2.5 py-2 text-left transition ${
                    index === highlight ? "bg-white/8" : "hover:bg-white/6"
                  }`}
                >
                  <Icon
                    name={isSearch ? "pin" : "recent"}
                    className="row-span-2 h-4 w-4 text-white/35"
                  />
                  <span className="truncate text-sm font-medium text-white">
                    {option.label}
                  </span>
                  <span className="row-span-2 hidden font-mono text-xs tabular-nums text-white/35 sm:block">
                    {fmt.coordinates(option.lat, option.lng)}
                  </span>
                  {option.detail && (
                    <span className="col-start-2 truncate text-xs text-white/40">
                      {option.detail}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
