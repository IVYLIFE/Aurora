/** Fixed-timestep used by the simulation accumulator. */
export declare const STEP: number;
/** How many fixed steps we run per real frame at most. Caps catch-up. */
export declare const MAX_STEPS = 3;
/** Smallest pool we ever allocate, even on a tiny canvas. */
export declare const MIN_COUNT = 1500;
/** Largest pool the engine will ever address. WebGL ≈ 300k, Canvas ≈ 80k. */
export declare const MAX_COUNT = 300000;
export declare const R2_X = 0.7548776662466927;
export declare const R2_Y = 0.5698402909980532;
/** Pull toward each particle's idle "home" position. */
export declare const IDLE_SPRING = 2.6;
/** Extra home-springs layered on during a scatter burst. */
export declare const SCATTER_SPRING = 20;
/** Decay rate for the transient scatter spring. */
export declare const SCATTER_PULSE_DECAY = 2.6;
/** Extra damping applied while a scatter pulse is active. */
export declare const HOME_PULSE_DAMPING = 4;
/** Maximum squared particle speed before clamping. */
export declare const MAX_SPEED_SQ: number;
export declare const SPEED_CAP = 2200;
/** Form-weight damping rate when transitioning in vs. out of the image. */
export declare const FORM_RATE_IN = 9;
export declare const FORM_RATE_OUT = 8.5;
/** Threshold where formWeight is snapped to the goal. */
export declare const FORM_EPSILON = 0.0005;
