"use client";

import { type CSSProperties, memo } from "react";
import { useI18n } from "@/app/i18n/context";
import type { Scale, VoyageObject, VoyageRegion } from "@/lib/voyage/data";
import { kmToPx } from "@/lib/voyage/scale";
import { MIN_DOT_PX, useVoyageFormat } from "./useVoyageFormat";

/** Vertical step between label rows (a three-line label), and the rows used. */
const ROW_STEP = 62;
const ROW_OFFSETS = [0, -1, 1, -2, 2].map((k) => k * ROW_STEP);
const LABEL_GAP = 20;
/** Rough advance of one character of the 11–14 px label text. */
const CHAR_PX = 6.6;

interface Props {
  scale: Scale;
  /** Where distance 0 sits on the track. */
  originPx: number;
  width: number;
  height: number;
}

interface PlacedLabel {
  object: VoyageObject;
  lines: [string, string, string];
  x: number;
  /** Offset from the ribbon's centre line. */
  dy: number;
}

/** Drawn size of a body: its true diameter, never below a visible dot. */
function drawnPx(scale: Scale, object: VoyageObject) {
  if (object.diameterKm === null) return 0;
  return Math.max(kmToPx(scale, object.diameterKm), MIN_DOT_PX);
}

/**
 * Labels sit right of their body; when bodies crowd together (the nearest
 * stars all fit within 30 pixels), later labels move to rows above and below
 * the centre line, joined to their body by a thin stem.
 */
function placeLabels(
  scale: Scale,
  originPx: number,
  linesOf: (object: VoyageObject) => [string, string, string],
): PlacedLabel[] {
  const rowEnds = ROW_OFFSETS.map(() => Number.NEGATIVE_INFINITY);

  return scale.objects.map((object) => {
    const lines = linesOf(object);
    const width = Math.max(...lines.map((line) => line.length)) * CHAR_PX + 12;
    const centre = originPx + kmToPx(scale, object.distanceKm);
    const size = drawnPx(scale, object);
    // A body wider than a screen is labelled just inside its near edge.
    const x =
      size > 2000 ? centre - size / 2 + 16 : centre + size / 2 + LABEL_GAP / 2;

    let row = rowEnds.findIndex((end) => end <= x);
    if (row === -1) row = rowEnds.indexOf(Math.min(...rowEnds));
    rowEnds[row] = x + width + LABEL_GAP;

    return { object, lines, x, dy: ROW_OFFSETS[row] };
  });
}

function bodyStyle(
  object: VoyageObject,
  size: number,
  height: number,
): CSSProperties {
  const { color, kind } = object;
  const diffuse = kind === "nebula" || kind === "galaxy" || kind === "cluster";

  // Wider than the ribbon: a box as tall as the ribbon, holding a circle of
  // the true radius drawn by the gradient, so no element grows absurdly tall.
  if (size > height) {
    const r = size / 2;
    return {
      width: size,
      height,
      top: 0,
      background: diffuse
        ? `radial-gradient(circle ${r}px at 50% 50%, ${color}66 0%, ${color}26 55%, transparent 100%)`
        : `radial-gradient(circle ${r}px at 50% 50%, #fff3d6 0%, ${color} 70%, #e07a1f 99.5%, transparent 100%)`,
    };
  }

  const tiny = size <= MIN_DOT_PX;
  return {
    width: size,
    height: size,
    top: height / 2 - size / 2,
    borderRadius: "9999px",
    background: diffuse
      ? `radial-gradient(circle, ${color}cc 0%, ${color}55 45%, transparent 72%)`
      : kind === "star" && !tiny
        ? `radial-gradient(circle, #fff3d6 0%, ${color} 70%, #e07a1f 100%)`
        : color,
    boxShadow: tiny || !diffuse ? `0 0 ${tiny ? 6 : 12}px ${color}88` : "none",
  };
}

function Region({
  region,
  scale,
  originPx,
  height,
  label,
}: {
  region: VoyageRegion;
  scale: Scale;
  originPx: number;
  height: number;
  label: string;
}) {
  const left = originPx + kmToPx(scale, region.startKm);
  const width = kmToPx(scale, region.endKm - region.startKm);
  const isBelt = region.id === "asteroidBelt";
  const band = height * (isBelt ? 0.32 : 0.46);

  return (
    <div
      className="absolute"
      style={{
        left,
        width,
        top: (height - band) / 2,
        height: band,
        background: isBelt
          ? `radial-gradient(${region.color}55 1px, transparent 1.5px) 0 0 / 18px 15px`
          : `linear-gradient(to bottom, transparent, ${region.color}1f 30%, ${region.color}2e 50%, ${region.color}1f 70%, transparent)`,
      }}
    >
      <span
        className="absolute bottom-1 left-3 whitespace-nowrap text-[11px] uppercase tracking-widest"
        style={{ color: `${region.color}aa` }}
      >
        {label}
      </span>
    </div>
  );
}

function VoyageTrack({ scale, originPx, width, height }: Props) {
  const { t } = useI18n();
  const format = useVoyageFormat(scale);
  const labels = placeLabels(scale, originPx, (object) => [
    t.voyage.objects[object.id].name,
    ...format.captions(object),
  ]);
  const centre = height / 2;

  return (
    <div className="relative" style={{ width, height }}>
      {scale.regions.map((region) => (
        <Region
          key={region.id}
          region={region}
          scale={scale}
          originPx={originPx}
          height={height}
          label={t.voyage.regions[region.id]}
        />
      ))}

      {scale.objects.map((object) => {
        const x = originPx + kmToPx(scale, object.distanceKm);

        if (object.kind === "horizon") {
          return (
            <div
              key={object.id}
              className="absolute top-0"
              style={{
                left: x - 1,
                width: 220,
                height,
                background: `linear-gradient(to right, ${object.color} 0, ${object.color} 2px, ${object.color}33 3px, transparent 100%)`,
              }}
            />
          );
        }

        const size = drawnPx(scale, object);
        return (
          <div
            key={object.id}
            className="absolute"
            style={{ left: x - size / 2, ...bodyStyle(object, size, height) }}
          />
        );
      })}

      {labels.map(({ object, lines, x, dy }) => {
        const bodyX = originPx + kmToPx(scale, object.distanceKm);
        return (
          <div key={`label-${object.id}`}>
            {dy !== 0 && (
              <div
                className="absolute w-px bg-white/15"
                style={{
                  left: bodyX,
                  top: Math.min(centre, centre + dy),
                  height: Math.abs(dy),
                }}
              />
            )}
            {dy !== 0 && (
              <div
                className="absolute h-px bg-white/15"
                style={{ left: bodyX, top: centre + dy, width: x - bodyX - 4 }}
              />
            )}
            <div
              className="absolute flex -translate-y-1/2 flex-col whitespace-nowrap rounded-md bg-black/60 px-1.5 py-0.5"
              style={{ left: x, top: centre + dy }}
            >
              <span
                className="text-sm font-semibold leading-tight"
                style={{ color: object.color }}
              >
                {lines[0]}
              </span>
              <span className="text-[11px] leading-snug text-white/55">
                {lines[1]}
              </span>
              <span className="text-[11px] leading-snug text-white/35">
                {lines[2]}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default memo(VoyageTrack);
