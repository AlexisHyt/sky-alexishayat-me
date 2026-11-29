"use client";

import {
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useFormatters, useI18n } from "@/app/i18n/context";
import { Icon } from "@/components/ui/icons";
import { SCALES, type ScaleId } from "@/lib/voyage/data";
import {
  journeyPx,
  kmToPx,
  neighbours,
  pxToKm,
  scaleEndKm,
  screenLengthMetres,
} from "@/lib/voyage/scale";
import TravelPanel from "./TravelPanel";
import { useVoyageFormat } from "./useVoyageFormat";
import VoyageMinimap from "./VoyageMinimap";
import VoyageTrack from "./VoyageTrack";

/** Until the ribbon is measured (server render, first paint). */
const DEFAULT_SIZE = { width: 800, height: 512 };

/** Pixels per wheel "line" when the browser reports lines, not pixels. */
const LINE_HEIGHT_PX = 16;

/**
 * The trip along one scale. The centre of the ribbon is "you": the track is
 * padded by half a viewport on each side, so distance 0 sits under the
 * centre at the start and the scroll offset *is* the distance travelled.
 */
export default function VoyageApp() {
  const { t } = useI18n();
  const f = useFormatters();
  const [scaleId, setScaleId] = useState<ScaleId>("solar");
  const scale = SCALES.find((entry) => entry.id === scaleId) ?? SCALES[0];
  const format = useVoyageFormat(scale);

  const frameRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLElement>(null);
  const [size, setSize] = useState(DEFAULT_SIZE);
  const [scrollPx, setScrollPx] = useState(0);

  // Track the ribbon's size: the padding and the label rows depend on it.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller === null) return;
    const observer = new ResizeObserver(() => {
      setSize({ width: scroller.clientWidth, height: scroller.clientHeight });
    });
    observer.observe(scroller);
    return () => observer.disconnect();
  }, []);

  // Read the scroll offset at most once per frame.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller === null) return;
    let frame = 0;
    const onScroll = () => {
      if (frame !== 0) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setScrollPx(scroller.scrollLeft);
      });
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // The wheel moves the ribbon sideways, and hands back to the page once the
  // ribbon is at either end. It has to be non-passive to cancel the default.
  useEffect(() => {
    const frame = frameRef.current;
    const scroller = scrollerRef.current;
    if (frame === null || scroller === null) return;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return; // pinch-zoom
      const raw =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;
      const delta =
        event.deltaMode === 1
          ? raw * LINE_HEIGHT_PX
          : event.deltaMode === 2
            ? raw * scroller.clientWidth
            : raw;
      const max = scroller.scrollWidth - scroller.clientWidth;
      if (
        (delta < 0 && scroller.scrollLeft <= 0) ||
        (delta > 0 && scroller.scrollLeft >= max - 1)
      ) {
        return;
      }
      event.preventDefault();
      scroller.scrollLeft += delta;
    };
    frame.addEventListener("wheel", onWheel, { passive: false });
    return () => frame.removeEventListener("wheel", onWheel);
  }, []);

  // Full screen covers the switch, the headline and the ribbon. Where the
  // Fullscreen API is missing (iPhone Safari), the stage still covers the
  // window as a fixed overlay, closed with Escape or the button.
  const stageRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => {
      if (document.fullscreenElement === null) setFullscreen(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFullscreen(false);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [fullscreen]);

  function toggleFullscreen() {
    if (fullscreen) {
      setFullscreen(false);
      if (document.fullscreenElement !== null) void document.exitFullscreen();
      return;
    }
    setFullscreen(true);
    const stage = stageRef.current;
    if (typeof stage?.requestFullscreen === "function") {
      // Refused (iframe, permissions): the fixed overlay remains.
      stage.requestFullscreen().catch(() => {});
    }
  }

  const jumpTo = useCallback(
    (km: number, smooth = true) => {
      scrollerRef.current?.scrollTo({
        left: kmToPx(scale, km),
        behavior: smooth ? "smooth" : "instant",
      });
    },
    [scale],
  );

  // Mouse drag pans the ribbon; touch keeps the browser's own swipe.
  const drag = useRef<{ x: number; scrollLeft: number } | null>(null);

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    drag.current = {
      x: event.clientX,
      scrollLeft: event.currentTarget.scrollLeft,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    if (drag.current === null) return;
    event.currentTarget.scrollLeft =
      drag.current.scrollLeft - (event.clientX - drag.current.x);
  }

  function handlePointerUp() {
    drag.current = null;
  }

  function selectScale(next: ScaleId) {
    if (next === scaleId) return;
    setScaleId(next);
    scrollerRef.current?.scrollTo({ left: 0 });
    setScrollPx(0);
  }

  const endKm = scaleEndKm(scale);
  const positionKm = pxToKm(scale, scrollPx);
  const { next } = neighbours(scale, positionKm);
  const last = scale.objects[scale.objects.length - 1];
  const originPx = size.width / 2;
  const trackWidth = size.width + journeyPx(scale);
  const perPx =
    scale.unit === "km"
      ? f.largeKm(scale.kmPerPx)
      : format.distance(scale.kmPerPx);

  return (
    <div className="flex flex-col gap-6">
      <div
        ref={stageRef}
        className={
          fullscreen
            ? "fixed inset-0 z-50 flex flex-col gap-4 overflow-hidden bg-[#07070f] p-4 sm:p-6 lg:flex-row"
            : "flex flex-col gap-6"
        }
      >
        {/* In full screen, the ribbon column takes what the travel panel
            leaves: below it on narrow screens, beside it from lg. */}
        <div
          className={
            fullscreen
              ? "flex min-h-0 min-w-0 flex-1 flex-col gap-4"
              : "flex flex-col gap-6"
          }
        >
          <div className="flex flex-col gap-3">
            <fieldset className="flex flex-wrap gap-2">
              <legend className="sr-only">{t.voyage.scaleSwitch}</legend>
              {SCALES.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={entry.id === scaleId}
                  onClick={() => selectScale(entry.id)}
                  className={`cursor-pointer rounded-xl border px-3 py-1.5 text-sm transition ${
                    entry.id === scaleId
                      ? "border-indigo-400/50 bg-indigo-400/14 text-white"
                      : "border-white/12 text-white/60 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {t.voyage.scales[entry.id]}
                </button>
              ))}
            </fieldset>
            <p className="text-sm text-white/50">
              {t.voyage.scaleNotes[scaleId]}
            </p>
          </div>

          {/* Headline, live with the scroll. Its lines change length as the
          numbers change, so each live line reserves its tallest height: a
          wrap must never push the ribbon up or down while it scrolls. */}
          <header className="flex flex-col gap-2">
            <p className="text-sm text-white/50">
              {t.voyage.scaleLabel(perPx)} ·{" "}
              {t.voyage.screenLength(
                f.screenLength(screenLengthMetres(scale)),
                t.voyage.objects[last.id].name,
              )}
            </p>
            <h2 className="min-h-[3lh] text-2xl font-bold tracking-tight text-white tabular-nums sm:min-h-[2lh] sm:text-3xl">
              {positionKm > 0
                ? t.voyage.traversed(format.distance(positionKm))
                : t.voyage.start}
            </h2>
            <p className="min-h-[2lh] text-sm text-white/70 tabular-nums sm:min-h-[1lh]">
              {next !== null
                ? t.voyage.next(
                    t.voyage.objects[next.id].name,
                    format.distance(next.distanceKm - positionKm),
                  )
                : t.voyage.end}
            </p>
          </header>

          <div
            ref={frameRef}
            className={`relative overflow-hidden rounded-2xl border border-white/10 bg-black ${
              fullscreen ? "min-h-0 flex-1" : "h-[28rem] sm:h-[34rem]"
            }`}
          >
            <section
              ref={scrollerRef}
              // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region must be focusable to scroll with the arrow keys
              tabIndex={0}
              aria-label={t.voyage.scroller}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              // The minimap below is the scrollbar: the native one is hidden.
              className="absolute inset-0 cursor-grab touch-pan-x overflow-x-auto overflow-y-hidden select-none [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-indigo-400 active:cursor-grabbing [&::-webkit-scrollbar]:hidden"
            >
              <VoyageTrack
                key={scaleId}
                scale={scale}
                originPx={originPx}
                width={trackWidth}
                height={size.height}
              />
            </section>

            {/* "You": the centre line of the ribbon */}
            <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/8" />

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-pressed={fullscreen}
              aria-label={
                fullscreen ? t.voyage.exitFullscreen : t.voyage.fullscreen
              }
              title={fullscreen ? t.voyage.exitFullscreen : t.voyage.fullscreen}
              className="absolute top-3 right-3 cursor-pointer rounded-lg border border-white/10 bg-black/60 p-2 text-white/70 backdrop-blur-sm transition hover:border-white/25 hover:text-white"
            >
              <Icon
                name={fullscreen ? "shrink" : "expand"}
                className="h-5 w-5"
              />
            </button>

            <div className="absolute inset-x-4 bottom-3 rounded-xl bg-black/70 px-3 pt-2 pb-1 backdrop-blur-sm">
              <VoyageMinimap
                scale={scale}
                endKm={endKm}
                positionKm={positionKm}
                onJump={jumpTo}
              />
            </div>
          </div>
        </div>

        <div
          className={
            fullscreen
              ? "max-h-[40%] shrink-0 overflow-y-auto lg:max-h-none lg:w-[24rem]"
              : ""
          }
        >
          <TravelPanel
            scale={scale}
            positionKm={positionKm}
            onJump={jumpTo}
            sidebar={fullscreen}
          />
        </div>
      </div>

      <p className="text-xs text-white/25">{t.voyage.credit}</p>
    </div>
  );
}
