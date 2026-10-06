import {
  DISTANCE_UNITS,
  fromLy,
  logFloor,
  logTickExponents,
  parseDistanceInput,
  scalePosition,
  toLy,
} from "@/lib/distances";

function assertClose(label: string, actual: number, expected: number) {
  const deviation = Math.abs(actual - expected) / Math.abs(expected);
  if (deviation > 1e-4) {
    throw new Error(`${label}: ${actual} au lieu de ${expected}.`);
  }
  console.log(`OK ${label}: ${actual}`);
}

function main() {
  // Reference values: 1 pc = 3.26156 ly, 1 ly = 63 241.08 au.
  assertClose("1 pc en al", toLy(1, "pc"), 3.26156);
  assertClose("1 al en UA", fromLy(1, "au"), 63_241.08);
  assertClose("1 al en km", fromLy(1, "km"), 9.4607e12);

  for (const unit of DISTANCE_UNITS) {
    for (const value of [4.2e-8, 1, 26_670, 1.04e10, 9.8e22]) {
      const back = fromLy(toLy(value, unit), unit);
      if (Math.abs(back - value) / value > 1e-12) {
        throw new Error(`Aller-retour ${unit} faussé pour ${value}: ${back}.`);
      }
    }
  }
  console.log("OK: allers-retours de conversion exacts pour chaque unité.");

  const parsed: [string, boolean, number | null][] = [
    ["10,4", true, 10.4],
    ["10.4", true, 10.4],
    ["26 670", true, 26_670],
    ["26 670", true, 26_670],
    ["26,670.5", true, 26_670.5],
    ["26.670,5", true, 26_670.5],
    ["26,670", false, 26_670],
    ["1,2,3", true, 123],
    ["1.04e10", true, 1.04e10],
    ["1,04e10", true, 1.04e10],
    ["1.04E-8", true, 1.04e-8],
    ["", true, null],
    ["abc", true, null],
    ["1e", true, null],
    ["1e5e5", true, null],
  ];
  for (const [text, decimalComma, expected] of parsed) {
    const value = parseDistanceInput(text, decimalComma);
    if (value !== expected) {
      throw new Error(
        `Saisie « ${text} » lue ${value} au lieu de ${expected}.`,
      );
    }
  }
  console.log(`OK: ${parsed.length} saisies lues correctement.`);

  // Earth, Sagittarius A* and TON 618, in light-years.
  const distances = [26_670, 1.04e10];
  const maxLy = Math.max(...distances);
  const floorLy = logFloor(Math.min(...distances));

  for (const mode of ["linear", "log"] as const) {
    const positions = [0, ...distances].map((ly) =>
      scalePosition(ly, mode, maxLy, floorLy),
    );
    if (positions[0] !== 0 || positions[positions.length - 1] !== 1) {
      throw new Error(`Échelle ${mode}: extrémités ${positions.join(", ")}.`);
    }
    for (let i = 1; i < positions.length; i++) {
      if (positions[i] <= positions[i - 1]) {
        throw new Error(
          `Échelle ${mode} non monotone: ${positions.join(", ")}.`,
        );
      }
    }
    console.log(
      `OK échelle ${mode}: ${positions.map((p) => p.toFixed(6)).join(" → ")}`,
    );
  }

  const exponents = logTickExponents(floorLy, maxLy);
  if (exponents.length === 0 || exponents.length > 7) {
    throw new Error(`Graduations: ${exponents.join(", ")}.`);
  }
  console.log(`OK graduations: 10^${exponents.join(", 10^")}`);
}

try {
  main();
} catch (error) {
  console.error(error);
  process.exit(1);
}
