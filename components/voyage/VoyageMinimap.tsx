"use client";

import { type KeyboardEvent, type PointerEvent, useRef } from "react";
import { useI18n } from "@/app/i18n/context";
import type { Scale } from "@/lib/voyage/data";
import { useVoyageFormat } from "./useVoyageFormat";

interface Props {
  scale: Scale;
  endKm: number;
  /** Distance currently under the centre of the ribbon. */
  positionKm: number;
  /** `smooth` animates a jump; dragging moves instantly. */
  onJump: (km: number, smooth?: boolean) => void;
}

/** Arrow keys move by this share of the trip, Page keys by ten times more. */
const KEY_STEP = 0.01;

/** Rough share of the bar taken by one character of a label. */
const CHAR_RATIO = 0.0085;

/** Past this share of the bar, labels hang to the left of their tick. */
const RIGHT_ALIGNED = 0.85;

/**
 * The whole trip on one linear bar. On a linear ruler the inner planets, or
 * the nearest stars, pile up at the very start: that pile-up is the point.
 */
export default function VoyageMinimap({
  scale,
  endKm,
  positionKm,
  onJump,
}: Props) {
  const { t } = useI18n();
  const format = useVoyageFormat(scale);

  // Two label rows, above and below the bar, filled from the far end so the
  // landmarks that stand alone keep their names. Each row remembers the left
  // edge of its leftmost label; labels near the end hang to the left.
  const rowStarts = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
  const labelRow = new Map<string, number>();
  for (const object of [...scale.objects].reverse()) {
    const ratio = object.distanceKm / endKm;
    const length = (t.voyage.objects[object.id].name.length + 2) * CHAR_RATIO;
    const [start, end] =
      ratio > RIGHT_ALIGNED ? [ratio - length, ratio] : [ratio, ratio + length];
    const row = rowStarts.findIndex((rowStart) => end <= rowStart);
    if (row !== -1) {
      rowStarts[row] = start;
      labelRow.set(object.id, row);
    }
  }

  const cursor = Math.min(Math.max(positionKm / endKm, 0), 1);
  const dragging = useRef(false);

  function kmAt(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    return Math.min(Math.max(ratio, 0), 1) * endKm;
  }

  // A press jumps there smoothly; keeping the button down scrubs instantly.
  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    onJump(kmAt(event), true);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (dragging.current) onJump(kmAt(event), false);
  }

  function handlePointerUp() {
    dragging.current = false;
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const steps: Record<string, number> = {
      ArrowRight: KEY_STEP,
      ArrowLeft: -KEY_STEP,
      PageDown: 10 * KEY_STEP,
      PageUp: -10 * KEY_STEP,
    };
    if (event.key === "Home") onJump(0);
    else if (event.key === "End") onJump(endKm);
    else if (event.key in steps) {
      onJump(Math.min(Math.max(cursor + steps[event.key], 0), 1) * endKm);
    } else return;
    event.preventDefault();
  }

  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs text-white/45">
        {t.voyage.minimap(format.distance(endKm))}
      </p>
      <div
        role="slider"
        tabIndex={0}
        aria-label={t.voyage.minimap(format.distance(endKm))}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(cursor * 100)}
        aria-valuetext={format.distance(positionKm)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className="relative h-12 w-full cursor-pointer touch-none select-none rounded-md focus-visible:outline-2 focus-visible:outline-indigo-400"
      >
        {/* Bar */}
        <span className="absolute inset-x-0 top-1/2 h-px bg-white/20" />
        {scale.regions.map((region) => (
          <span
            key={region.id}
            className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full"
            style={{
              left: `${(region.startKm / endKm) * 100}%`,
              width: `${((region.endKm - region.startKm) / endKm) * 100}%`,
              background: `${region.color}40`,
            }}
          />
        ))}

        {scale.objects.map((object) => {
          const left = `${(object.distanceKm / endKm) * 100}%`;
          const row = labelRow.get(object.id);
          return (
            <span key={object.id}>
              <span
                className="absolute top-1/2 h-3 w-px -translate-y-1/2"
                style={{ left, background: object.color }}
              />
              {row !== undefined && (
                <span
                  className={`absolute whitespace-nowrap text-[11px] ${
                    row === 0 ? "top-0" : "bottom-0"
                  } ${object.distanceKm / endKm > RIGHT_ALIGNED ? "-translate-x-full" : ""}`}
                  style={{ left, color: object.color }}
                >
                  {t.voyage.objects[object.id].name}
                </span>
              )}
            </span>
          );
        })}

        {/* You */}
        <span
          className="absolute top-1/2 h-5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
          style={{ left: `${cursor * 100}%` }}
        />
      </div>
    </div>
  );
}
