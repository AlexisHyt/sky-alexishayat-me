/** Unit conversions shared by the voyage data and its checks. */

/** IAU 2012 resolution B2. */
export const KM_PER_AU = 149_597_870.7;

/** Julian year × c, the IAU definition of the light-year. */
export const KM_PER_LY = 9_460_730_472_580.8;

/** IAU 2015 resolution B2. */
export const KM_PER_PC = 3.085_677_581_491_367e13;

/** IAU 2015 resolution B3, nominal solar radius. */
export const SOLAR_RADIUS_KM = 695_700;

export const SECONDS_PER_JULIAN_YEAR = 365.25 * 86_400;

export const ly = (value: number) => value * KM_PER_LY;
export const pc = (value: number) => value * KM_PER_PC;
export const kpc = (value: number) => pc(value * 1e3);
export const mpc = (value: number) => pc(value * 1e6);
/** Diameter of a star from its radius in solar radii. */
export const solarRadii = (value: number) => 2 * value * SOLAR_RADIUS_KM;
