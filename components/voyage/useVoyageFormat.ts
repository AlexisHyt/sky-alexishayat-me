"use client";

import { useMemo } from "react";
import { useFormatters, useI18n } from "@/app/i18n/context";
import type { Scale, VoyageObject } from "@/lib/voyage/data";
import { sizeReadsInKm } from "@/lib/voyage/scale";
import { KM_PER_LY } from "@/lib/voyage/units";

/** Smallest disc drawn, so that sub-pixel bodies stay visible. */
export const MIN_DOT_PX = 3;

/** Distances and sizes read in the scale's own unit: km, or light-years. */
export function useVoyageFormat(scale: Scale) {
  const { t } = useI18n();
  const f = useFormatters();

  return useMemo(() => {
    const distance = (km: number) =>
      scale.unit === "km" ? f.largeKm(km) : f.lightYears(km / KM_PER_LY);

    const size = (km: number) =>
      sizeReadsInKm(scale, km) ? f.largeKm(km) : f.lightYears(km / KM_PER_LY);

    /** Two caption lines: "planète · 6 792 km de large", "ce disque fait 3 pixels". */
    const captions = (object: VoyageObject): [string, string] => {
      const kind = t.voyage.objects[object.id].kind;
      if (object.diameterKm === null) return [kind, t.voyage.horizonNote];
      const px = object.diameterKm / scale.kmPerPx;
      const dot =
        px >= MIN_DOT_PX
          ? t.voyage.dotTrue(f.pixels(px), Math.round(px) >= 2)
          : t.voyage.dotEnlarged(f.pixels(px));
      return [`${kind} · ${t.voyage.size(size(object.diameterKm))}`, dot];
    };

    return { distance, size, captions };
  }, [scale, f, t]);
}
