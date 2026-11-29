/**
 * Sizes and distances drawn by the voyage page, one list per scale.
 *
 * Every value carries its source. Distances are measured from the scale's
 * origin (the Sun, or the Earth for the universe) and laid on a single
 * straight line whatever the object's direction in the sky: the ribbon shows
 * how far things are, not where.
 */

import { comovingDistanceKm, particleHorizonKm } from "./cosmology";
import { KM_PER_AU, KM_PER_LY, kpc, ly, mpc, pc, solarRadii } from "./units";

export type ScaleId = "solar" | "milkyWay" | "universe";

export type ObjectKind =
  | "star"
  | "planet"
  | "nebula"
  | "cluster"
  | "galaxy"
  | "blackHole"
  | "quasar"
  | "horizon";

export type VoyageObjectId =
  | "sun"
  | "mercury"
  | "venus"
  | "earth"
  | "mars"
  | "jupiter"
  | "saturn"
  | "uranus"
  | "neptune"
  | "proxima"
  | "sirius"
  | "vega"
  | "pleiades"
  | "betelgeuse"
  | "orion"
  | "eagle"
  | "crab"
  | "sgrA"
  | "lmc"
  | "milkyWay"
  | "andromeda"
  | "triangulum"
  | "whirlpool"
  | "sombrero"
  | "m87"
  | "virgo"
  | "coma"
  | "quasar3c273"
  | "jades"
  | "cmb"
  | "horizon";

export type VoyageRegionId = "asteroidBelt" | "galacticDisk";

export interface VoyageObject {
  id: VoyageObjectId;
  kind: ObjectKind;
  /** From the scale's origin, centre to centre. */
  distanceKm: number;
  /** `null` when the object has no meaningful size (a horizon). */
  diameterKm: number | null;
  color: string;
  source: string;
}

/** A stretch of the line rather than a body: a belt, a galactic disk. */
export interface VoyageRegion {
  id: VoyageRegionId;
  startKm: number;
  endKm: number;
  color: string;
  source: string;
}

export interface Scale {
  id: ScaleId;
  kmPerPx: number;
  /** How distances read on this scale. */
  unit: "km" | "ly";
  objects: VoyageObject[];
  regions: VoyageRegion[];
}

export type SpeedId = "walk" | "tgv" | "voyager" | "light";

export const SPEEDS: { id: SpeedId; kmPerSecond: number }[] = [
  { id: "walk", kmPerSecond: 5 / 3600 },
  // Top commercial speed of the French TGV lines.
  { id: "tgv", kmPerSecond: 320 / 3600 },
  // NASA/JPL: about 61 000 km/h relative to the Sun.
  { id: "voyager", kmPerSecond: 17 },
  // Exact, by definition of the metre.
  { id: "light", kmPerSecond: 299_792.458 },
];

/** NASA Planetary Fact Sheet: mean distance (semi-major axis) and diameter. */
const FACT_SHEET = "NASA Planetary Fact Sheet";

const SOLAR_SYSTEM: Scale = {
  id: "solar",
  kmPerPx: 2_000,
  unit: "km",
  objects: [
    {
      id: "sun",
      kind: "star",
      distanceKm: 0,
      diameterKm: solarRadii(1),
      color: "#ffb84d",
      source: "IAU 2015 B3, nominal solar radius",
    },
    {
      id: "mercury",
      kind: "planet",
      distanceKm: 57.9e6,
      diameterKm: 4_879,
      color: "#b8b2a8",
      source: FACT_SHEET,
    },
    {
      id: "venus",
      kind: "planet",
      distanceKm: 108.2e6,
      diameterKm: 12_104,
      color: "#e8c98a",
      source: FACT_SHEET,
    },
    {
      id: "earth",
      kind: "planet",
      distanceKm: 149.6e6,
      diameterKm: 12_756,
      color: "#5b9bf0",
      source: FACT_SHEET,
    },
    {
      id: "mars",
      kind: "planet",
      distanceKm: 228.0e6,
      diameterKm: 6_792,
      color: "#e0683c",
      source: FACT_SHEET,
    },
    {
      id: "jupiter",
      kind: "planet",
      distanceKm: 778.5e6,
      diameterKm: 142_984,
      color: "#d9a066",
      source: FACT_SHEET,
    },
    {
      id: "saturn",
      kind: "planet",
      distanceKm: 1_432.0e6,
      diameterKm: 120_536,
      color: "#e6cf8b",
      source: FACT_SHEET,
    },
    {
      id: "uranus",
      kind: "planet",
      distanceKm: 2_867.0e6,
      diameterKm: 51_118,
      color: "#8ee3ef",
      source: FACT_SHEET,
    },
    {
      id: "neptune",
      kind: "planet",
      distanceKm: 4_515.0e6,
      diameterKm: 49_528,
      color: "#5577ff",
      source: FACT_SHEET,
    },
  ],
  regions: [
    {
      id: "asteroidBelt",
      startKm: 2.2 * KM_PER_AU,
      endKm: 3.2 * KM_PER_AU,
      color: "#a8a29e",
      source: "NASA Solar System Exploration, main belt 2.2–3.2 AU",
    },
  ],
};

const MILKY_WAY: Scale = {
  id: "milkyWay",
  kmPerPx: KM_PER_LY,
  unit: "ly",
  objects: [
    {
      id: "sun",
      kind: "star",
      distanceKm: 0,
      diameterKm: solarRadii(1),
      color: "#ffb84d",
      source: "IAU 2015 B3, nominal solar radius",
    },
    {
      id: "proxima",
      kind: "star",
      distanceKm: pc(1000 / 768.0665),
      diameterKm: solarRadii(0.1542),
      color: "#ff7a4d",
      source: "Gaia DR3 parallax 768.07 mas; radius Boyajian et al. 2012",
    },
    {
      id: "sirius",
      kind: "star",
      distanceKm: pc(1000 / 379.21),
      diameterKm: solarRadii(1.711),
      color: "#cfe0ff",
      source: "Hipparcos (van Leeuwen 2007) 379.21 mas; radius Kervella 2003",
    },
    {
      id: "vega",
      kind: "star",
      distanceKm: pc(1000 / 130.23),
      diameterKm: solarRadii(2.59),
      color: "#dbe6ff",
      source:
        "Hipparcos (van Leeuwen 2007) 130.23 mas; mean radius Yoon et al. 2010",
    },
    {
      id: "pleiades",
      kind: "cluster",
      distanceKm: pc(136.2),
      // 110′ apparent diameter at 136.2 pc.
      diameterKm: pc(2 * 136.2 * Math.tan(((110 / 60) * Math.PI) / 360)),
      color: "#9cc3ff",
      source: "Gaia DR2 (Lodieu et al. 2019) 136.2 pc; apparent size 110′",
    },
    {
      id: "betelgeuse",
      kind: "star",
      distanceKm: pc(168),
      diameterKm: solarRadii(764),
      color: "#ff6b3d",
      source: "Joyce et al. 2020: 168 pc, 764 R☉",
    },
    {
      id: "orion",
      kind: "nebula",
      distanceKm: pc(414),
      diameterKm: ly(24),
      color: "#f472b6",
      source: "Menten et al. 2007 (VLBA parallax) 414 pc",
    },
    {
      id: "eagle",
      kind: "nebula",
      distanceKm: kpc(1.74),
      diameterKm: ly(70),
      color: "#34d399",
      source: "Hillenbrand et al. 1993: 1.74 kpc",
    },
    {
      id: "crab",
      kind: "nebula",
      distanceKm: kpc(2.0),
      diameterKm: ly(11),
      color: "#60a5fa",
      source: "Trimble 1973: 2.0 kpc",
    },
    {
      id: "sgrA",
      kind: "blackHole",
      distanceKm: kpc(8.178),
      // Schwarzschild diameter 4GM/c² for 4.152 × 10⁶ M☉ (2.953 km per M☉ radius).
      diameterKm: 2 * 2.953 * 4.152e6,
      color: "#f59e0b",
      source: "GRAVITY Collaboration 2019: 8.178 kpc, 4.152 × 10⁶ M☉",
    },
    {
      id: "lmc",
      kind: "galaxy",
      distanceKm: kpc(49.59),
      diameterKm: ly(32_200),
      color: "#c4b5fd",
      source: "Pietrzyński et al. 2019: 49.59 kpc",
    },
  ],
  regions: [
    {
      id: "galacticDisk",
      // The Sun sits 8.178 kpc from the centre of a disk ~100 000 ly across:
      // looking outward through the centre, the far edge is beyond it.
      startKm: 0,
      endKm: kpc(8.178) + ly(50_000),
      color: "#818cf8",
      source: "GRAVITY 2019 for the Sun's offset; ~100 000 ly disk (NASA)",
    },
  ],
};

const UNIVERSE: Scale = {
  id: "universe",
  kmPerPx: 100_000 * KM_PER_LY,
  unit: "ly",
  objects: [
    {
      id: "milkyWay",
      kind: "galaxy",
      distanceKm: 0,
      diameterKm: ly(100_000),
      color: "#818cf8",
      source: "NASA, ~100 000 ly disk",
    },
    {
      id: "lmc",
      kind: "galaxy",
      distanceKm: kpc(49.59),
      diameterKm: ly(32_200),
      color: "#c4b5fd",
      source: "Pietrzyński et al. 2019: 49.59 kpc",
    },
    {
      id: "andromeda",
      kind: "galaxy",
      distanceKm: kpc(785),
      diameterKm: ly(152_000),
      color: "#a5b4fc",
      source: "McConnachie et al. 2005: 785 kpc; D25 diameter (RC3)",
    },
    {
      id: "triangulum",
      kind: "galaxy",
      distanceKm: kpc(840),
      diameterKm: ly(61_100),
      color: "#93c5fd",
      source: "Freedman et al. 1991: 840 kpc; D25 diameter (RC3)",
    },
    {
      id: "whirlpool",
      kind: "galaxy",
      distanceKm: mpc(8.58),
      diameterKm: ly(76_000),
      color: "#67e8f9",
      source: "McQuinn et al. 2016 (TRGB): 8.58 Mpc",
    },
    {
      id: "sombrero",
      kind: "galaxy",
      distanceKm: mpc(9.55),
      diameterKm: ly(49_000),
      color: "#fde68a",
      source: "McQuinn et al. 2016 (TRGB): 9.55 Mpc",
    },
    {
      id: "virgo",
      kind: "cluster",
      distanceKm: mpc(16.5),
      // Virial radius ≈ 2.2 Mpc.
      diameterKm: mpc(4.4),
      color: "#f9a8d4",
      source: "Mei et al. 2007: 16.5 Mpc; virial radius Fouqué et al. 2001",
    },
    {
      id: "m87",
      kind: "galaxy",
      distanceKm: mpc(16.8),
      diameterKm: ly(120_000),
      color: "#fdba74",
      source: "Event Horizon Telescope Collaboration 2019: 16.8 Mpc",
    },
    {
      id: "coma",
      kind: "cluster",
      // Measured by redshift (NED z = 0.0231): far enough for the Hubble flow.
      distanceKm: comovingDistanceKm(0.0231),
      diameterKm: mpc(6),
      color: "#fca5a5",
      source: "NED z = 0.0231; ~3 Mpc radius (Kubo et al. 2007)",
    },
    {
      id: "quasar3c273",
      kind: "quasar",
      distanceKm: comovingDistanceKm(0.158339),
      // The quasar itself is light-days across; its host galaxy is drawn.
      diameterKm: ly(100_000),
      color: "#e0f2fe",
      source: "Schmidt 1963, NED z = 0.158339",
    },
    {
      id: "jades",
      kind: "galaxy",
      distanceKm: comovingDistanceKm(14.18),
      // Half-light radius ≈ 260 pc.
      diameterKm: pc(520),
      color: "#fb7185",
      source: "Carniani et al. 2024; ALMA z = 14.18 (Schouws et al. 2025)",
    },
    {
      id: "cmb",
      kind: "horizon",
      distanceKm: comovingDistanceKm(1089.8),
      diameterKm: null,
      color: "#fb923c",
      source: "Planck 2018: last scattering at z = 1089.8",
    },
    {
      id: "horizon",
      kind: "horizon",
      distanceKm: particleHorizonKm(),
      diameterKm: null,
      color: "#f43f5e",
      source: "Particle horizon, flat ΛCDM with Planck 2018 parameters",
    },
  ],
  regions: [],
};

export const SCALES: Scale[] = [SOLAR_SYSTEM, MILKY_WAY, UNIVERSE];
