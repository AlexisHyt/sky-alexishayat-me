/** Geometry of the voyage ribbon: from kilometres to pixels and back. */

import type { Scale, VoyageObject } from "./data";
import { KM_PER_LY } from "./units";

/** Size of a CSS reference pixel, 1/96 inch, in metres. */
export const CSS_PX_METRES = 0.0254 / 96;

/**
 * Widest element every current browser lays out reliably; Firefox stops near
 * 17.9 million pixels, so the longest ribbon must stay well under it.
 */
export const MAX_TRACK_PX = 16_000_000;

export function kmToPx(scale: Scale, km: number) {
  return km / scale.kmPerPx;
}

export function pxToKm(scale: Scale, px: number) {
  return px * scale.kmPerPx;
}

/** Farthest point drawn: the far edge of the last object or region. */
export function scaleEndKm(scale: Scale) {
  let end = 0;
  for (const object of scale.objects) {
    end = Math.max(end, object.distanceKm + (object.diameterKm ?? 0) / 2);
  }
  for (const region of scale.regions) end = Math.max(end, region.endKm);
  return end;
}

/** Length of the journey itself, from the origin to the end, in pixels. */
export function journeyPx(scale: Scale) {
  return kmToPx(scale, scaleEndKm(scale));
}

/** How much physical screen the journey would cover, in metres. */
export function screenLengthMetres(scale: Scale) {
  return journeyPx(scale) * CSS_PX_METRES;
}

export function travelSeconds(km: number, kmPerSecond: number) {
  return km / kmPerSecond;
}

/** The last object at or behind `km`, and the next one ahead. */
export function neighbours(
  scale: Scale,
  km: number,
): { previous: VoyageObject | null; next: VoyageObject | null } {
  let previous: VoyageObject | null = null;
  let next: VoyageObject | null = null;
  for (const object of scale.objects) {
    if (object.distanceKm <= km) previous = object;
    else if (next === null) next = object;
  }
  return { previous, next };
}

/** On light-year scales, sizes below ~1/100 ly read better in kilometres. */
export function sizeReadsInKm(scale: Scale, km: number) {
  return scale.unit === "km" || km < 0.01 * KM_PER_LY;
}
