"use client";

import { useRef, useState } from "react";
import { useFormatters, useI18n } from "@/app/i18n/context";
import {
  DISTANCE_UNITS,
  type DistanceUnit,
  fromLy,
  parseDistanceInput,
  type ScaleMode,
  toLy,
} from "@/lib/distances";
import DistanceScale, { type ScalePoint } from "./DistanceScale";

const EARTH_COLOR = "#3b82f6";

/** Cycled through as objects are added; each row keeps its colour for life. */
const PALETTE = [
  "#fbbf24",
  "#f472b6",
  "#34d399",
  "#a78bfa",
  "#fb923c",
  "#38bdf8",
  "#f87171",
  "#a3e635",
];

const SCALE_MODES: ScaleMode[] = ["log", "linear"];

interface Row {
  id: number;
  name: string;
  /** What the visitor typed, in the unit shown at the time. */
  text: string;
  /** The parsed distance; `null` while the field is empty or invalid. */
  ly: number | null;
}

/** Below this, two distances are treated as equal rather than "1 times farther". */
const SAME_DISTANCE_RATIO = 1.0005;

function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  optionLabel,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (next: T) => void;
  optionLabel: (option: T) => string;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-xs text-white/40">{label}</legend>
      <div className="flex flex-wrap gap-1 rounded-xl border border-white/10 bg-white/4 p-1">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm transition ${
              value === option
                ? "bg-indigo-500/25 text-white"
                : "text-white/50 hover:text-white/80"
            }`}
          >
            {optionLabel(option)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function DistancesApp() {
  const { t, locale } = useI18n();
  const fmt = useFormatters();
  const [unit, setUnit] = useState<DistanceUnit>("ly");
  const [mode, setMode] = useState<ScaleMode>("log");
  const [rows, setRows] = useState<Row[]>([
    { id: 0, name: "", text: "", ly: null },
    { id: 1, name: "", text: "", ly: null },
  ]);
  const nextId = useRef(2);

  const colorOf = (id: number) => PALETTE[id % PALETTE.length];
  const nameOf = (row: Row, index: number) =>
    row.name.trim() || t.distances.unnamed(index + 1);

  function updateRow(id: number, patch: Partial<Row>) {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  }

  function changeDistance(id: number, text: string) {
    const value = parseDistanceInput(text, locale === "fr");
    updateRow(id, {
      text,
      ly: value !== null && value > 0 ? toLy(value, unit) : null,
    });
  }

  // The stored distance is the truth: switching units rewrites the fields
  // from it, so going back and forth never accumulates rounding.
  function changeUnit(next: DistanceUnit) {
    setUnit(next);
    setRows((current) =>
      current.map((row) =>
        row.ly === null
          ? row
          : { ...row, text: fmt.distanceInput(fromLy(row.ly, next)) },
      ),
    );
  }

  function addRow() {
    const id = nextId.current++;
    setRows((current) => [...current, { id, name: "", text: "", ly: null }]);
  }

  function removeRow(id: number) {
    setRows((current) => current.filter((row) => row.id !== id));
  }

  const objects: ScalePoint[] = rows
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => row.ly !== null)
    .map(({ row, index }) => ({
      id: String(row.id),
      name: nameOf(row, index),
      ly: row.ly as number,
      color: colorOf(row.id),
    }))
    .sort((a, b) => a.ly - b.ly);

  const points: ScalePoint[] = [
    { id: "earth", name: t.distances.earth, ly: 0, color: EARTH_COLOR },
    ...objects,
  ];

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-2xl border border-white/8 bg-white/3 px-5 py-4 text-sm text-white/55">
        {t.distances.intro}
      </section>

      <div className="flex flex-wrap gap-4">
        <SegmentedControl
          label={t.distances.unitLabel}
          options={DISTANCE_UNITS}
          value={unit}
          onChange={changeUnit}
          optionLabel={(option) => t.distances.units[option]}
        />
        <SegmentedControl
          label={t.distances.scaleLabel}
          options={SCALE_MODES}
          value={mode}
          onChange={setMode}
          optionLabel={(option) => t.distances.scales[option]}
        />
      </div>

      {/* Inputs */}
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-white/40">
          {t.distances.objectsSection}
        </h2>
        <ul className="flex flex-col gap-2">
          {rows.map((row, index) => {
            const invalid = row.text.trim() !== "" && row.ly === null;
            const nameId = `distance-name-${row.id}`;
            const valueId = `distance-value-${row.id}`;
            const errorId = `distance-error-${row.id}`;

            return (
              <li
                key={row.id}
                className="flex flex-col gap-2 rounded-2xl border border-white/8 bg-white/3 px-4 py-3"
              >
                <div className="flex items-end gap-2">
                  <span
                    aria-hidden
                    className="mb-3.5 size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: colorOf(row.id) }}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
                    <label
                      htmlFor={nameId}
                      className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-white/40"
                    >
                      {t.distances.nameLabel}
                      <input
                        id={nameId}
                        type="text"
                        value={row.name}
                        onChange={(event) =>
                          updateRow(row.id, { name: event.target.value })
                        }
                        placeholder={
                          t.distances.namePlaceholders[index] ??
                          t.distances.namePlaceholderOther
                        }
                        className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-white/30 outline-none transition focus:border-indigo-400/60 focus:bg-white/8 focus:ring-1 focus:ring-indigo-400/40"
                      />
                    </label>
                    <label
                      htmlFor={valueId}
                      className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-white/40"
                    >
                      {t.distances.distanceLabel(fmt.distanceSymbol(unit))}
                      <input
                        id={valueId}
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        value={row.text}
                        onChange={(event) =>
                          changeDistance(row.id, event.target.value)
                        }
                        placeholder={t.distances.distancePlaceholders[index]}
                        aria-invalid={invalid}
                        aria-describedby={invalid ? errorId : undefined}
                        className={`w-full rounded-xl border bg-white/5 px-3 py-2.5 font-mono text-sm text-white placeholder-white/30 outline-none transition focus:bg-white/8 focus:ring-1 ${
                          invalid
                            ? "border-red-500/40 focus:ring-red-400/40"
                            : "border-white/10 focus:border-indigo-400/60 focus:ring-indigo-400/40"
                        }`}
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRow(row.id)}
                    aria-label={t.distances.remove(nameOf(row, index))}
                    className="mb-1 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/40 transition hover:bg-white/8 hover:text-white/80"
                  >
                    ×
                  </button>
                </div>
                {invalid && (
                  <p id={errorId} className="pl-4.5 text-xs text-red-400">
                    {t.distances.invalid}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          onClick={addRow}
          className="self-start cursor-pointer rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white/80 transition hover:border-white/20 hover:bg-white/10"
        >
          + {t.distances.add}
        </button>
      </section>

      {/* Segment and comparison */}
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-white/40">
          {t.distances.scaleSection}
        </h2>

        {objects.length === 0 ? (
          <p className="rounded-2xl border border-white/8 bg-white/3 px-5 py-4 text-sm text-white/40">
            {t.distances.empty}
          </p>
        ) : (
          <>
            <DistanceScale points={points} unit={unit} mode={mode} />
            <p className="text-xs text-white/25">
              {t.distances.scaleHints[mode]}
            </p>

            <ol className="flex flex-col gap-2">
              {objects.map((object, index) => {
                const previous = index > 0 ? objects[index - 1] : null;
                const ratio = previous ? object.ly / previous.ly : null;

                return (
                  <li
                    key={object.id}
                    className="flex flex-col gap-1 rounded-2xl border border-white/8 bg-white/3 px-5 py-3 sm:flex-row sm:items-center sm:gap-5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span
                        aria-hidden
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: object.color }}
                      />
                      <span className="truncate text-sm font-medium text-white/90">
                        {object.name}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 sm:items-end sm:text-right">
                      <span className="font-mono text-sm text-white/85">
                        {fmt.distance(fromLy(object.ly, unit), unit)}{" "}
                        <span className="font-sans text-xs text-white/35">
                          {t.distances.fromEarth}
                        </span>
                      </span>
                      {previous && ratio !== null && (
                        <span className="text-xs text-white/40">
                          {ratio < SAME_DISTANCE_RATIO
                            ? t.distances.same(previous.name)
                            : `${t.distances.ratio(fmt.magnitude(ratio), previous.name)} · ${t.distances.gap(
                                fmt.distance(
                                  fromLy(object.ly - previous.ly, unit),
                                  unit,
                                ),
                                previous.name,
                              )}`}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </section>
    </div>
  );
}
