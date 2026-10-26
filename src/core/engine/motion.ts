import type { ParticleSwarm } from "./index";

/* ------------------------------------------------------------------ *
 *  Three swarming motions on top of any pattern.                    *
 *                                                                    *
 *    0 — attract  : pointer attracts within radius                   *
 *    1 — repel    : pointer repels within radius                    *
 *    2 — whirl    : tangential circular sweep around the centre      *
 *                                                                    *
 *  Pointer is consulted only by attract / repel; whirl runs its     *
 *  own field. Pointer *velocity* is added to every scatter burst so  *
 *  a fast swipe flings particles in the direction of the flick.     *
 * ------------------------------------------------------------------ */

export const MOTION_COUNT = 3;

declare module "./index" {
    interface ParticleSwarm {
        currentMotionMode(): number;
    }
}

export function installMotion(T: typeof ParticleSwarm): void {
    T.prototype.currentMotionMode = function (this: ParticleSwarm): number {
        const idx = Math.round(this.motion * (MOTION_COUNT - 1));
        return Math.max(0, Math.min(MOTION_COUNT - 1, idx));
    };
}
