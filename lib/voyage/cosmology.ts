/**
 * Comoving distances for the "observable universe" scale, from a flat ΛCDM
 * model with the Planck 2018 parameters (TT,TE,EE+lowE+lensing+BAO,
 * Planck Collaboration 2020, A&A 641, A6, table 2).
 *
 * The comoving distance is the one measured today, after expansion: it is
 * the only one that puts every object, and the edge of the observable
 * universe, on the same ruler.
 */

import { KM_PER_LY } from "./units";

const SPEED_OF_LIGHT_KM_S = 299_792.458;
const H0 = 67.66; // km/s/Mpc
const OMEGA_M = 0.3111;
/** Photons plus three massless-neutrino species: Ωγh² × (1 + 0.2271 × 3.046). */
const OMEGA_R = (2.469e-5 * (1 + 0.2271 * 3.046)) / (H0 / 100) ** 2;
/** Flatness closes the budget. */
const OMEGA_L = 1 - OMEGA_M - OMEGA_R;

const KM_PER_MPC = 3.085_677_581_491_367e19;
const HUBBLE_DISTANCE_KM = (SPEED_OF_LIGHT_KM_S / H0) * KM_PER_MPC;

/**
 * D_C = c/H0 ∫ da / (a² E(a)) from a = 1/(1+z) to 1, written in the scale
 * factor so that z → ∞ (the particle horizon) stays a finite integral:
 * a² E(a) = √(Ωr + Ωm a + ΩΛ a⁴).
 */
function comovingKm(scaleFactor: number): number {
  const steps = 20_000; // even, for Simpson's rule
  const h = (1 - scaleFactor) / steps;
  const f = (a: number) =>
    1 / Math.sqrt(OMEGA_R + OMEGA_M * a + OMEGA_L * a ** 4);

  let sum = f(scaleFactor) + f(1);
  for (let i = 1; i < steps; i++) {
    sum += (i % 2 === 0 ? 2 : 4) * f(scaleFactor + i * h);
  }
  return HUBBLE_DISTANCE_KM * (h / 3) * sum;
}

/** Comoving distance today of an object seen at redshift `z`. */
export function comovingDistanceKm(z: number): number {
  return comovingKm(1 / (1 + z));
}

/** Radius of the observable universe: the particle horizon, z → ∞. */
export function particleHorizonKm(): number {
  return comovingKm(0);
}

export function comovingDistanceLy(z: number): number {
  return comovingDistanceKm(z) / KM_PER_LY;
}
