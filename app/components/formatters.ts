/** Shared, locale-aware formatting helpers for the astronomical panels. */

import { LOCALE_TAGS, type Locale } from "@/app/i18n/dictionaries";
import type { DistanceUnit } from "@/lib/distances";

/** How each language writes a duration; French spaces its units, English does not. */
interface DurationStyle {
  hourMinute: (hours: number, minutes: string) => string;
  minuteSecond: (minutes: number, seconds: string) => string;
  minutesOnly: (minutes: number) => string;
  secondsOnly: (seconds: number) => string;
}

const DURATION_STYLES: Record<Locale, DurationStyle> = {
  fr: {
    hourMinute: (hours, minutes) => `${hours} h ${minutes}`,
    minuteSecond: (minutes, seconds) => `${minutes} min ${seconds} s`,
    minutesOnly: (minutes) => `${minutes} min`,
    secondsOnly: (seconds) => `${seconds} s`,
  },
  en: {
    hourMinute: (hours, minutes) => `${hours}h ${minutes}m`,
    minuteSecond: (minutes, seconds) => `${minutes}m ${seconds}s`,
    minutesOnly: (minutes) => `${minutes}m`,
    secondsOnly: (seconds) => `${seconds}s`,
  },
};

const COMPASS_POINTS: Record<Locale, readonly string[]> = {
  // French names the west "Ouest", so its compass runs O rather than W.
  fr: [
    "N",
    "NNE",
    "NE",
    "ENE",
    "E",
    "ESE",
    "SE",
    "SSE",
    "S",
    "SSO",
    "SO",
    "OSO",
    "O",
    "ONO",
    "NO",
    "NNO",
  ],
  en: [
    "N",
    "NNE",
    "NE",
    "ENE",
    "E",
    "ESE",
    "SE",
    "SSE",
    "S",
    "SSW",
    "SW",
    "WSW",
    "W",
    "WNW",
    "NW",
    "NNW",
  ],
};

const RELATIVE_DAYS: Record<
  Locale,
  { today: string; tomorrow: string; inDays: (days: number) => string }
> = {
  fr: {
    today: "aujourd'hui",
    tomorrow: "demain",
    inDays: (days) => `dans ${days} jours`,
  },
  en: {
    today: "today",
    tomorrow: "tomorrow",
    inDays: (days) => `in ${days} days`,
  },
};

/** Used for the transits, which are decades or centuries apart. */
const RELATIVE_YEARS: Record<Locale, (years: number) => string> = {
  fr: (years) => `dans ${years} an${years > 1 ? "s" : ""}`,
  en: (years) => `in ${years} year${years > 1 ? "s" : ""}`,
};

const DAYS_PER_YEAR = 365.2425;

/** Symbols written after a distance; French writes "al" and "UA". */
const DISTANCE_SYMBOLS: Record<Locale, Record<DistanceUnit, string>> = {
  fr: { ly: "al", km: "km", au: "UA", pc: "pc" },
  en: { ly: "ly", km: "km", au: "AU", pc: "pc" },
};

const SUPERSCRIPT_DIGITS = "⁰¹²³⁴⁵⁶⁷⁸⁹";

/** 10¹⁵, 10⁻⁸ — `Intl` has no notation that reads well in running text. */
export function formatPowerOfTen(exponent: number) {
  const digits = [...String(Math.abs(exponent))]
    .map((digit) => SUPERSCRIPT_DIGITS[Number(digit)])
    .join("");
  return `10${exponent < 0 ? "⁻" : ""}${digits}`;
}

/**
 * A number spanning any order of magnitude, kept short: plain below a
 * million, compact up to the trillions ("10,4 Md", "10.4B"), and as a power
 * of ten beyond, or for tiny values ("9,46 × 10¹⁵").
 */
export function formatMagnitude(value: number, locale: Locale) {
  const tag = LOCALE_TAGS[locale];
  const abs = Math.abs(value);
  if (abs === 0) return new Intl.NumberFormat(tag).format(0);

  if (abs >= 1e15 || abs < 1e-3) {
    // toExponential rounds the mantissa itself, so 9.999e14 cannot become 10 × 10¹⁴.
    const [mantissa, exponent] = value.toExponential(2).split("e");
    const shown = new Intl.NumberFormat(tag, {
      maximumFractionDigits: 2,
    }).format(Number(mantissa));
    return `${shown} × ${formatPowerOfTen(Number(exponent))}`;
  }

  return new Intl.NumberFormat(tag, {
    notation: abs >= 1e6 ? "compact" : "standard",
    maximumSignificantDigits: abs >= 1e6 ? 3 : 4,
  }).format(value);
}

/** 26 670 al, 10,4 Md al, 2,52 × 10¹⁷ km. */
export function formatDistance(
  value: number,
  unit: DistanceUnit,
  locale: Locale,
) {
  return `${formatMagnitude(value, locale)} ${DISTANCE_SYMBOLS[locale][unit]}`;
}

export function distanceSymbol(unit: DistanceUnit, locale: Locale) {
  return DISTANCE_SYMBOLS[locale][unit];
}

/**
 * A value written back into a text field: no grouping, the locale's decimal
 * mark, and "1,04e10" for extreme values, all of which the parser reads back.
 */
export function formatDistanceInput(value: number, locale: Locale) {
  const plain = new Intl.NumberFormat(LOCALE_TAGS[locale], {
    useGrouping: false,
    maximumSignificantDigits: 10,
  });
  const abs = Math.abs(value);

  if (abs !== 0 && (abs >= 1e9 || abs < 1e-4)) {
    const [mantissa, exponent] = value.toExponential(9).split("e");
    return `${plain.format(Number(mantissa))}e${Number(exponent)}`;
  }
  return plain.format(value);
}

export function formatFullDate(iso: string, locale: Locale) {
  return new Date(iso).toLocaleDateString(LOCALE_TAGS[locale], {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatShortDate(iso: string, locale: Locale) {
  return new Date(iso).toLocaleDateString(LOCALE_TAGS[locale], {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function formatTime(iso: string, locale: Locale) {
  return new Date(iso).toLocaleTimeString(LOCALE_TAGS[locale], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/** 14:32 CET — the same clock time, with the browser time zone spelled out. */
export function formatTimeWithZone(iso: string, locale: Locale) {
  const parts = new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "short",
  }).formatToParts(new Date(iso));

  const hour = parts.find((part) => part.type === "hour")?.value ?? "--";
  const minute = parts.find((part) => part.type === "minute")?.value ?? "--";
  const zone = parts.find((part) => part.type === "timeZoneName")?.value ?? "";
  return `${hour}:${minute} ${zone}`;
}

/**
 * 14:32 — the clock time where the weather happens, not where the reader is.
 *
 * OpenWeatherMap gives a place's zone as an offset rather than a name, so the
 * instant is shifted by it and then read in UTC.
 */
export function formatTimeAtOffset(
  iso: string,
  locale: Locale,
  offsetSec: number,
) {
  const shifted = new Date(new Date(iso).getTime() + offsetSec * 1000);

  return shifted.toLocaleTimeString(LOCALE_TAGS[locale], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  });
}

/** That same offset spelled out: UTC+2, UTC−3:30, UTC. */
export function formatUtcOffset(offsetSec: number) {
  if (offsetSec === 0) return "UTC";

  const minutes = Math.round(Math.abs(offsetSec) / 60);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const sign = offsetSec < 0 ? "−" : "+";

  return `UTC${sign}${hours}${rest === 0 ? "" : `:${String(rest).padStart(2, "0")}`}`;
}

export function formatKm(km: number, locale: Locale) {
  return `${new Intl.NumberFormat(LOCALE_TAGS[locale]).format(km)} km`;
}

/** 1 013 hPa — `Intl` has no sanctioned hectopascal unit, hence the suffix. */
export function formatPressure(hectopascals: number, locale: Locale) {
  return `${new Intl.NumberFormat(LOCALE_TAGS[locale]).format(hectopascals)} hPa`;
}

/** 18 °C in French, 18°C in English: `Intl` knows where the space goes. */
export function formatTemperature(celsius: number, locale: Locale) {
  return new Intl.NumberFormat(LOCALE_TAGS[locale], {
    style: "unit",
    unit: "celsius",
    maximumFractionDigits: 0,
  }).format(celsius);
}

/** 24 km/h */
export function formatSpeed(kmh: number, locale: Locale) {
  return new Intl.NumberFormat(LOCALE_TAGS[locale], {
    style: "unit",
    unit: "kilometer-per-hour",
    maximumFractionDigits: 0,
  }).format(kmh);
}

/** 3,4 mm of rain or melted snow. */
export function formatMillimetres(mm: number, locale: Locale) {
  return new Intl.NumberFormat(LOCALE_TAGS[locale], {
    style: "unit",
    unit: "millimeter",
    maximumFractionDigits: 1,
  }).format(mm);
}

/** A 0–1 ratio written as a percentage: 0.35 becomes 35 %. */
export function formatPercent(ratio: number, locale: Locale) {
  return new Intl.NumberFormat(LOCALE_TAGS[locale], {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(ratio);
}

/** 13 h 45 */
export function formatDurationHM(seconds: number, locale: Locale) {
  const total = Math.max(0, Math.round(seconds / 60));
  return DURATION_STYLES[locale].hourMinute(
    Math.floor(total / 60),
    String(total % 60).padStart(2, "0"),
  );
}

/** 3 min 20 s, for the short central phase of an eclipse. */
export function formatDurationMinutes(minutes: number, locale: Locale) {
  const style = DURATION_STYLES[locale];
  if (minutes < 1) return style.secondsOnly(Math.round(minutes * 60));

  const whole = Math.floor(minutes);
  const seconds = Math.round((minutes - whole) * 60);
  return seconds > 0
    ? style.minuteSecond(whole, String(seconds))
    : style.minutesOnly(whole);
}

/** +2 min 14 s, always signed, used for day-length variations. */
export function formatSignedDuration(seconds: number, locale: Locale) {
  const style = DURATION_STYLES[locale];
  const sign = seconds < 0 ? "−" : "+";
  const abs = Math.abs(Math.round(seconds));
  const minutes = Math.floor(abs / 60);
  const rest = abs % 60;

  if (minutes === 0) return `${sign}${style.secondsOnly(rest)}`;
  return `${sign}${style.minuteSecond(minutes, String(rest).padStart(2, "0"))}`;
}

/** Turn an azimuth in degrees into a compass point (N, ENE, SO/SW…). */
export function compassPoint(azimuth: number, locale: Locale) {
  const index = Math.round((((azimuth % 360) + 360) % 360) / 22.5) % 16;
  return COMPASS_POINTS[locale][index];
}

/** Relative day count: "aujourd'hui", "demain", "dans 12 jours". */
export function formatInDays(iso: string, fromISO: string, locale: Locale) {
  const words = RELATIVE_DAYS[locale];
  const days = Math.round(
    (new Date(iso).getTime() - new Date(fromISO).getTime()) /
      (24 * 60 * 60 * 1000),
  );

  if (days <= 0) return words.today;
  if (days === 1) return words.tomorrow;
  return words.inDays(days);
}

/**
 * Countdown for distant events: "dans 6 ans" beyond a year, and the plain day
 * count below it, where years would round everything to zero.
 */
export function formatInYears(iso: string, fromISO: string, locale: Locale) {
  const days =
    (new Date(iso).getTime() - new Date(fromISO).getTime()) /
    (24 * 60 * 60 * 1000);

  if (days < DAYS_PER_YEAR) return formatInDays(iso, fromISO, locale);
  return RELATIVE_YEARS[locale](Math.round(days / DAYS_PER_YEAR));
}
