"use client";

import { type CSSProperties, useState } from "react";
import { useFormatters, useI18n } from "@/app/i18n/context";
import { type Scale, SPEEDS, type SpeedId } from "@/lib/voyage/data";
import { travelSeconds } from "@/lib/voyage/scale";

interface Props {
  scale: Scale;
  /** Distance currently under the centre of the ribbon. */
  positionKm: number;
  onJump: (km: number) => void;
  /** In the full-screen side column (lg and up): one column, not two. */
  sidebar?: boolean;
}

/** How long the trip from the origin to each landmark takes, at a few speeds. */
export default function TravelPanel({
  scale,
  positionKm,
  onJump,
  sidebar = false,
}: Props) {
  const { t } = useI18n();
  const f = useFormatters();
  const [speedId, setSpeedId] = useState<SpeedId>("light");
  const speed = SPEEDS.find((entry) => entry.id === speedId) ?? SPEEDS[0];

  const destinations = scale.objects.filter((object) => object.distanceKm > 0);
  // The landmark the ribbon is at, or just past.
  const current = destinations.findLast(
    (object) => object.distanceKm <= positionKm * 1.0001,
  );

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0f0f1c] p-5">
      {/* The speed comes first: it is what the times below depend on. */}
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 text-xs font-semibold uppercase tracking-widest text-white/40">
          {t.voyage.speedSwitch}
        </legend>
        {SPEEDS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            aria-pressed={entry.id === speedId}
            onClick={() => setSpeedId(entry.id)}
            className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm transition ${
              entry.id === speedId
                ? "border-amber-300 bg-amber-300 text-[#07070f]"
                : "border-white/15 text-white/75 hover:border-white/30 hover:text-white"
            }`}
          >
            {t.voyage.speeds[entry.id]}
          </button>
        ))}
      </fieldset>

      <p className="text-sm text-white/55">{t.voyage.speedNotes[speedId]}</p>

      <h2 className="mt-2 text-lg font-semibold text-white">
        {t.voyage.panelTitle(t.voyage.origins[scale.id])}
      </h2>

      {/* Two columns read top to bottom, so the nearest landmarks (the inner
          planets) stay together in the first one. */}
      <ul
        className={`grid gap-x-8 sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-[repeat(var(--rows),auto)] ${
          sidebar ? "lg:grid-flow-row lg:grid-cols-1 lg:grid-rows-none" : ""
        }`}
        style={
          { "--rows": Math.ceil(destinations.length / 2) } as CSSProperties
        }
      >
        {destinations.map((object) => (
          <li key={object.id} className="border-t border-white/8">
            <button
              type="button"
              onClick={() => onJump(object.distanceKm)}
              aria-label={t.voyage.jumpTo(t.voyage.objects[object.id].name)}
              className={`flex w-full cursor-pointer items-baseline justify-between gap-4 rounded-md px-1 py-2 text-left text-sm transition hover:bg-white/5 ${
                current?.id === object.id ? "bg-white/6" : ""
              }`}
            >
              <span className="font-medium" style={{ color: object.color }}>
                {t.voyage.objects[object.id].name}
              </span>
              <span className="shrink-0 font-mono text-white/85">
                {f.longDuration(
                  travelSeconds(object.distanceKm, speed.kmPerSecond),
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {scale.id === "universe" && (
        <p className="text-xs text-white/40">{t.voyage.expansionNote}</p>
      )}
    </section>
  );
}
