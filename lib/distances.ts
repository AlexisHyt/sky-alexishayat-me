/**
 * Distance comparison: unit conversions and the scale the objects are laid
 * out on. Every distance is kept in light-years internally, so switching the
 * displayed unit converts the values instead of reinterpreting them.
 */

export const DISTANCE_UNITS = ["ly", "km", "au", "pc"] as const;

export type DistanceUnit = (typeof DISTANCE_UNITS)[number];

export type ScaleMode = "linear" | "log";

/** Astronomical unit, fixed by the IAU in 2012. */
export const KM_PER_AU = 149_597_870.7;

/** Light-year: the distance light travels in one Julian year (365.25 days). */
export const KM_PER_LY = 9_460_730_472_580.8;

/** Parsec: the distance at which 1 au subtends one arcsecond. */
export const AU_PER_PC = 648_000 / Math.PI;

const KM_PER_UNIT: Record<DistanceUnit, number> = {
  ly: KM_PER_LY,
  km: 1,
  au: KM_PER_AU,
  pc: AU_PER_PC * KM_PER_AU,
};

export function isDistanceUnit(value: string): value is DistanceUnit {
  return (DISTANCE_UNITS as readonly string[]).includes(value);
}

export function toLy(value: number, unit: DistanceUnit) {
  return (value * KM_PER_UNIT[unit]) / KM_PER_LY;
}

export function fromLy(ly: number, unit: DistanceUnit) {
  return (ly * KM_PER_LY) / KM_PER_UNIT[unit];
}

/**
 * Read a number typed by hand: "10,4", "10.4", "26 670", "26,670.5" or
 * "1.04e10". Returns `null` when the text is not a finite number.
 *
 * When both separators appear, the last one is the decimal mark. A lone comma
 * is a decimal mark where the language writes it so (French), and a thousands
 * separator otherwise (English); several commas are always thousands.
 */
export function parseDistanceInput(
  text: string,
  decimalComma = true,
): number | null {
  let cleaned = text.trim().replace(/[\s\u00a0\u202f'_]/g, "");
  if (cleaned === "") return null;

  const [mantissa, exponent, ...rest] = cleaned.split(/e/i);
  if (rest.length > 0) return null;

  let normalised = mantissa;
  const lastComma = normalised.lastIndexOf(",");
  const lastDot = normalised.lastIndexOf(".");

  if (lastComma !== -1 && lastDot !== -1) {
    normalised =
      lastComma > lastDot
        ? normalised.replace(/\./g, "").replace(",", ".")
        : normalised.replace(/,/g, "");
  } else if (lastComma !== -1) {
    normalised =
      decimalComma && normalised.indexOf(",") === lastComma
        ? normalised.replace(",", ".")
        : normalised.replace(/,/g, "");
  }

  cleaned = exponent === undefined ? normalised : `${normalised}e${exponent}`;
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(cleaned)) return null;

  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/**
 * Where a distance sits along the segment, from 0 (the Earth) to 1 (the
 * farthest object).
 *
 * A logarithmic scale has no room for zero, so the Earth is pinned to the
 * origin by convention and the axis starts one decade below the nearest
 * object (`floorLy`), which keeps that object off the Earth's dot.
 */
export function scalePosition(
  ly: number,
  mode: ScaleMode,
  maxLy: number,
  floorLy: number,
) {
  if (ly <= 0 || maxLy <= 0) return 0;

  const ratio =
    mode === "linear"
      ? ly / maxLy
      : (Math.log10(ly) - Math.log10(floorLy)) /
        (Math.log10(maxLy) - Math.log10(floorLy));

  return Math.min(Math.max(ratio, 0), 1);
}

/** Start of the logarithmic axis: one decade below the nearest object. */
export function logFloor(minLy: number) {
  return minLy / 10;
}

/**
 * Powers of ten (as exponents) worth labelling between `min` and `max`,
 * thinned out to at most `maxTicks` so the labels never crowd each other.
 */
export function logTickExponents(min: number, max: number, maxTicks = 7) {
  if (!(min > 0) || !(max > min)) return [];

  const first = Math.ceil(Math.log10(min));
  const last = Math.floor(Math.log10(max));
  const span = last - first + 1;
  if (span <= 0) return [];

  const step = Math.ceil(span / maxTicks);
  const exponents: number[] = [];
  for (let exponent = first; exponent <= last; exponent += step) {
    exponents.push(exponent);
  }
  return exponents;
}
