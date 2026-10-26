/* ------------------------------------------------------------------ *
 *  Numeric tunables referenced by every other engine module.          *
 *  Keeping them in one file lets one place change every constant.     *
 * ------------------------------------------------------------------ */

/** Fixed-timestep used by the simulation accumulator. */
export const STEP = 1 / 60;

/** How many fixed steps we run per real frame at most. Caps catch-up. */
export const MAX_STEPS = 3;

/** Smallest pool we ever allocate, even on a tiny canvas. */
export const MIN_COUNT = 1500;

/** Largest pool the engine will ever address. WebGL ≈ 300k, Canvas ≈ 80k. */
export const MAX_COUNT = 300000;

/* Distinct seeds / sequences --------------------------------------- */

// Plastic-number R2 low-discrepancy pair, used to spread idle particles
// across the canvas.
export const R2_X = 0.7548776662466927;
export const R2_Y = 0.5698402909980532;

/* Physics tunables -------------------------------------------------- */

/** Pull toward each particle's idle "home" position. */
export const IDLE_SPRING = 2.6;

/** Extra home-springs layered on during a scatter burst. */
export const SCATTER_SPRING = 20;

/** Decay rate for the transient scatter spring. */
export const SCATTER_PULSE_DECAY = 2.6;

/** Extra damping applied while a scatter pulse is active. */
export const HOME_PULSE_DAMPING = 4;

/** Maximum squared particle speed before clamping. */
export const MAX_SPEED_SQ = 2200 * 2200;
export const SPEED_CAP = 2200;

/** Form-weight damping rate when transitioning in vs. out of the image. */
export const FORM_RATE_IN = 9;
export const FORM_RATE_OUT = 8.5;

/** Threshold where formWeight is snapped to the goal. */
export const FORM_EPSILON = 0.0005;
