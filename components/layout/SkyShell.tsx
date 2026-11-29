"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { useI18n } from "@/app/i18n/context";
import LocationPicker from "@/components/location/LocationPicker";
import { useLocation } from "@/components/location/LocationProvider";
import { Icon } from "@/components/ui/icons";
import { GROUPS, LOCATION_FREE, TAB_HREFS, tabFromPathname } from "./tabs";

/**
 * Page frame shared by every tool: the location and the navigation, in a
 * sidebar on large screens and a bar with a "Menu" button below that. Each
 * tool is its own route, rendered as `children`.
 */
export default function SkyShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { location, setLocation } = useLocation();
  const tab = tabFromPathname(usePathname());
  const [menuOpen, setMenuOpen] = useState(false);

  const locationFree = tab !== null && LOCATION_FREE.has(tab);

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-10">
      {/* Mobile bar: location and a button unfolding the tools */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <LocationPicker
          variant="chip"
          location={location}
          onLocationChange={setLocation}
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
          {tab !== null && (
            <span className="max-w-32 truncate text-white/45">
              · {t.tabs[tab]}
            </span>
          )}
        </button>
      </div>

      <aside
        className={`${menuOpen ? "flex" : "hidden"} flex-col gap-6 rounded-2xl border border-white/10 bg-[#0f0f1c] p-3 lg:sticky lg:top-6 lg:flex lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0`}
      >
        <div className="hidden lg:block">
          <LocationPicker
            variant="card"
            location={location}
            onLocationChange={setLocation}
            muted={locationFree}
          />
        </div>

        <nav
          id="sky-navigation"
          aria-label={t.tabs.label}
          className="flex flex-col gap-5"
        >
          {GROUPS.map((group) => (
            <div key={group.id} className="flex flex-col gap-0.5">
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-widest text-white/30">
                {t.tabs.groups[group.id]}
              </p>
              {group.tabs.map((id) => (
                <Link
                  key={id}
                  href={TAB_HREFS[id]}
                  aria-current={tab === id ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition ${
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
                </Link>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-col gap-4">
        {locationFree && location !== null && (
          <p className="text-xs text-white/35">
            {t.location.notUsed(t.tabs[tab])}
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
