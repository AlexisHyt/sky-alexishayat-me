/**
 * Sanity checks for the voyage page: ordering, ribbon lengths, translations,
 * and a few values that can be checked against well-known figures.
 */

import { DICTIONARIES, LOCALES } from "@/app/i18n/dictionaries";
import { formatLongDuration } from "@/components/ui/formatters";
import { comovingDistanceLy, particleHorizonKm } from "@/lib/voyage/cosmology";
import { SCALES, SPEEDS } from "@/lib/voyage/data";
import {
  journeyPx,
  kmToPx,
  MAX_TRACK_PX,
  screenLengthMetres,
  travelSeconds,
} from "@/lib/voyage/scale";
import { KM_PER_LY } from "@/lib/voyage/units";

let failures = 0;

function check(condition: boolean, message: string) {
  if (!condition) {
    failures++;
    console.error(`✗ ${message}`);
  }
}

function close(actual: number, expected: number, tolerance: number) {
  return Math.abs(actual - expected) <= tolerance;
}

for (const scale of SCALES) {
  const px = journeyPx(scale);
  console.log(
    `${scale.id.padEnd(9)} ${Math.round(px).toLocaleString("fr-FR").padStart(11)} px · ${screenLengthMetres(scale).toFixed(0)} m d'écran`,
  );

  check(px < MAX_TRACK_PX, `${scale.id}: ruban trop long (${px} px)`);
  check(
    scale.objects[0].distanceKm === 0,
    `${scale.id}: le premier objet doit être l'origine`,
  );

  for (let i = 1; i < scale.objects.length; i++) {
    const before = scale.objects[i - 1];
    const object = scale.objects[i];
    check(
      object.distanceKm > before.distanceKm,
      `${scale.id}: ${object.id} devrait être après ${before.id}`,
    );
  }

  for (const object of scale.objects) {
    check(
      object.source.trim().length > 0,
      `${scale.id}: ${object.id} sans source`,
    );
    for (const locale of LOCALES) {
      const names = DICTIONARIES[locale].voyage.objects[object.id];
      check(
        names !== undefined && names.name.length > 0,
        `${locale}: traduction manquante pour ${object.id}`,
      );
    }
  }
}

const solar = SCALES.find((scale) => scale.id === "solar");
const milkyWay = SCALES.find((scale) => scale.id === "milkyWay");
if (solar === undefined || milkyWay === undefined) {
  throw new Error("Échelles manquantes.");
}

const light = SPEEDS.find((speed) => speed.id === "light");
if (light === undefined) throw new Error("Vitesse de la lumière manquante.");

const earth = solar.objects.find((object) => object.id === "earth");
const neptune = solar.objects.find((object) => object.id === "neptune");
const proxima = milkyWay.objects.find((object) => object.id === "proxima");
if (earth === undefined || neptune === undefined || proxima === undefined) {
  throw new Error("Objets de référence manquants.");
}

// Sunlight reaches the Earth in about 8 min 19 s.
const earthSeconds = travelSeconds(earth.distanceKm, light.kmPerSecond);
check(
  close(earthSeconds, 499, 2),
  `Soleil → Terre : ${earthSeconds.toFixed(1)} s au lieu de ~499 s`,
);
check(
  formatLongDuration(earthSeconds, "fr") === "8 min",
  `Format : ${formatLongDuration(earthSeconds, "fr")}`,
);

// At 2 000 km per pixel, Neptune sits ~2.26 million pixels away.
check(
  close(kmToPx(solar, neptune.distanceKm), 2_257_500, 1),
  `Neptune à ${kmToPx(solar, neptune.distanceKm)} px`,
);

// Proxima Centauri: 4.25 light-years.
check(
  close(proxima.distanceKm / KM_PER_LY, 4.246, 0.01),
  `Proxima à ${(proxima.distanceKm / KM_PER_LY).toFixed(3)} al`,
);

// Observable universe ≈ 46 billion light-years in radius, the CMB just inside.
const horizonGly = particleHorizonKm() / KM_PER_LY / 1e9;
const cmbGly = comovingDistanceLy(1089.8) / 1e9;
check(close(horizonGly, 46.2, 0.4), `Horizon : ${horizonGly.toFixed(2)} Gal`);
check(close(cmbGly, 45.3, 0.4), `Fond diffus : ${cmbGly.toFixed(2)} Gal`);

console.log(
  `Horizon ${horizonGly.toFixed(2)} Gal · fond diffus ${cmbGly.toFixed(2)} Gal · lumière → Terre ${earthSeconds.toFixed(0)} s`,
);

if (failures > 0) {
  console.error(`${failures} vérification(s) en échec.`);
  process.exit(1);
}
console.log("✓ Voyage : toutes les vérifications passent.");
