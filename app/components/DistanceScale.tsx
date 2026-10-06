"use client";

import { useEffect, useRef, useState } from "react";
import { useFormatters, useI18n } from "@/app/i18n/context";
import {
  type DistanceUnit,
  fromLy,
  logFloor,
  logTickExponents,
  type ScaleMode,
  scalePosition,
  toLy,
} from "@/lib/distances";

export interface ScalePoint {
  id: string;
  name: string;
  ly: number;
  color: string;
}

interface Props {
  /** The Earth included, sorted by increasing distance. */
  points: ScalePoint[];
  unit: DistanceUnit;
  mode: ScaleMode;
}

/** Height of the whole figure, and how far each label row sits from the axis. */
const HEIGHT = 232;
const AXIS_Y = HEIGHT / 2;
const LABEL_HEIGHT = 34;
/** Label rows, nearest first: negative above the axis, positive below. */
const LEVELS = [-1, 1, -2, 2] as const;
const LEVEL_OFFSET = { 1: 38, 2: 80 } as const;
/** Width a label roughly takes, used to keep two labels of a row apart. */
const LABEL_WIDTH_PX = 128;

interface PlacedLabel extends ScalePoint {
  x: number;
  level: (typeof LEVELS)[number];
}

/**
 * Spread the labels over four rows so neighbours do not overlap: each one goes
 * to the nearest row whose previous label is far enough to the left, or, when
 * the segment is crowded, to the row that has been free the longest.
 */
function placeLabels(
  points: (ScalePoint & { x: number })[],
  widthPx: number,
): PlacedLabel[] {
  const minGap = widthPx > 0 ? (LABEL_WIDTH_PX / widthPx) * 100 : 25;
  const lastX = new Map<number, number>(LEVELS.map((level) => [level, -1e9]));

  return points.map((point) => {
    const free = LEVELS.find(
      (level) => point.x - (lastX.get(level) ?? -1e9) >= minGap,
    );
    const level =
      free ??
      LEVELS.reduce((best, level) =>
        (lastX.get(level) ?? 0) < (lastX.get(best) ?? 0) ? level : best,
      );
    lastX.set(level, point.x);
    return { ...point, level };
  });
}

export default function DistanceScale({ points, unit, mode }: Props) {
  const { t } = useI18n();
  const fmt = useFormatters();
  const containerRef = useRef<HTMLDivElement>(null);
  const [widthPx, setWidthPx] = useState(0);

  useEffect(() => {
    const element = containerRef.current;
    if (element === null) return;

    const observer = new ResizeObserver(([entry]) => {
      setWidthPx(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const distances = points.map((point) => point.ly).filter((ly) => ly > 0);
  const maxLy = Math.max(...distances);
  const floorLy = logFloor(Math.min(...distances));

  const placed = placeLabels(
    points.map((point) => ({
      ...point,
      x: scalePosition(point.ly, mode, maxLy, floorLy) * 100,
    })),
    widthPx,
  );

  const max = fromLy(maxLy, unit);
  const ticks =
    mode === "log"
      ? logTickExponents(fromLy(floorLy, unit), max).map((exponent) => ({
          key: `e${exponent}`,
          x:
            scalePosition(toLy(10 ** exponent, unit), mode, maxLy, floorLy) *
            100,
          label: fmt.powerOfTen(exponent),
        }))
      : [0.25, 0.5, 0.75, 1].map((fraction) => ({
          key: `f${fraction}`,
          x: fraction * 100,
          label: fmt.magnitude(max * fraction),
        }));

  return (
    <figure
      aria-label={t.distances.scaleLabelAria}
      className="rounded-2xl border border-white/8 bg-white/3 px-6 py-2"
    >
      <div ref={containerRef} className="relative" style={{ height: HEIGHT }}>
        {/* Axis */}
        <div
          className="absolute inset-x-0 h-px bg-white/25"
          style={{ top: AXIS_Y }}
        />

        {/* Ticks */}
        {ticks.map((tick) => (
          <div
            key={tick.key}
            className="absolute flex -translate-x-1/2 flex-col items-center"
            style={{ left: `${tick.x}%`, top: AXIS_Y - 4 }}
          >
            <div className="h-2 w-px bg-white/25" />
            <span className="mt-0.5 font-mono text-[10px] leading-none whitespace-nowrap text-white/30">
              {tick.label}
            </span>
          </div>
        ))}
        <span
          className="absolute right-0 font-mono text-[10px] text-white/30"
          style={{ bottom: 0 }}
        >
          {fmt.distanceSymbol(unit)}
        </span>

        {/* Leader lines and labels */}
        {placed.map((point) => {
          const above = point.level < 0;
          const offset = LEVEL_OFFSET[Math.abs(point.level) as 1 | 2];
          const align =
            point.x < 12
              ? "left-0 items-start text-left"
              : point.x > 88
                ? "right-0 items-end text-right"
                : "left-1/2 -translate-x-1/2 items-center text-center";

          return (
            <div
              key={point.id}
              className="absolute"
              style={{ left: `${point.x}%` }}
            >
              <div
                className="absolute w-px opacity-50"
                style={{
                  backgroundColor: point.color,
                  top: above ? AXIS_Y - offset : AXIS_Y,
                  height: offset,
                }}
              />
              <div
                className={`absolute flex w-max max-w-36 flex-col ${align}`}
                style={{
                  top: above ? AXIS_Y - offset - LABEL_HEIGHT : AXIS_Y + offset,
                  height: LABEL_HEIGHT,
                  justifyContent: above ? "flex-end" : "flex-start",
                }}
              >
                <span
                  className="max-w-full truncate text-xs font-medium"
                  style={{ color: point.color }}
                >
                  {point.name}
                </span>
                <span className="font-mono text-[10px] text-white/45">
                  {fmt.distance(fromLy(point.ly, unit), unit)}
                </span>
              </div>
            </div>
          );
        })}

        {/* Dots, drawn last so they sit above the leader lines */}
        {placed.map((point) => (
          <div
            key={point.id}
            className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-background"
            style={{
              left: `${point.x}%`,
              top: AXIS_Y,
              backgroundColor: point.color,
            }}
          />
        ))}
      </div>
    </figure>
  );
}
