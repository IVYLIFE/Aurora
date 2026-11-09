import { ParticleSwarm } from "./index";
import { mulberry32 } from "../math";

/* ------------------------------------------------------------------ *
 *  Six clearly distinct scatter shapes. Each lives on a tiny pair of *
 *  pure functions (computeHomes, computeImpulse) so the engine keeps *
 *  doing exactly one typed-array pass per frame.                      *
 *    Free       — uniform random across the whole canvas             *
 *    Concentric — densely-packed rings with 3-D depth (fast outer)     *
 *    Spiral     — single Fermat arm, even density                    *
 *    Radial     — straight spokes outward from the centre             *
 *    Swirl      — logarithmic-spiral arms                            *
 *    Shards     — orthogonal tiled grid (like a cube projection)      *
 * ------------------------------------------------------------------ */

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const TAU = Math.PI * 2;

/** Per-impulse context shared across all patterns. */
interface ScatterCtx {
    /** Pseudo-random stream re-seeded every `scatter()` so the same
     *  pattern still produces a different visual each press. */
    random: () => number;
    /** Diagonal of the canvas — used as a reach for burst speeds. */
    reach: number;
    /** Per-particle jitter magnitude for warm-up velocity noise. */
    kick: number;
}

/** Build a fresh, re-seeded context for one impulse call. */
function scatterCtx(s: ParticleSwarm): ScatterCtx {
    const reach = Math.hypot(s.width, s.height);
    return {
        random: mulberry32(s.scatterSeed || 0xc0ffee),
        reach,
        kick: reach * 0.18,
    };
}

type HomesFn = (s: ParticleSwarm) => void;
type ImpulseFn = (s: ParticleSwarm, ctx: ScatterCtx) => void;

interface Pattern {
    id: string;
    label: string;
    homes: HomesFn;
    impulse: ImpulseFn;
}

declare module "./index" {
    interface ParticleSwarm {
        currentPatternMode(): number;
        currentPatternName(): string;
        updateIdleTargets(): void;
        applyImpulse(): void;
    }
}

export const PATTERN_COUNT = 6;
export const PATTERN_NAMES: readonly string[] = [
    "Free",
    "Concentric",
    "Spiral",
    "Radial",
    "Swirl",
    "Shards",
];

function makeFree(): Pattern {
    return {
        id: "Free",
        label: "Free",
        homes(s) {
            // True uniform randomness — no R2 structure, no halo, no sphere.
            for (let i = 0; i < s.count; i++) {
                s.ix[i] = Math.random() * s.width;
                s.iy[i] = Math.random() * s.height;
            }
        },
        impulse(s, ctx) {
            const { x, y, vx, vy, count } = s;
            const { reach, random } = ctx;
            for (let i = 0; i < count; i++) {
                const ang = random() * TAU;
                const speed = reach * (0.6 + random() * 0.9);
                vx[i] = Math.cos(ang) * speed + (random() - 0.5) * reach * 0.4;
                vy[i] = Math.sin(ang) * speed + (random() - 0.5) * reach * 0.4;
                // Light outward push so the cloud breaks ties with the
                // previous image silhouette after release.
                const dx = x[i] - (s.centerX || s.width * 0.5);
                const dy = y[i] - (s.centerY || s.height * 0.5);
                const d = Math.hypot(dx, dy) + 0.0001;
                vx[i] += (dx / d) * reach * 0.05;
                vy[i] += (dy / d) * reach * 0.05;
            }
        },
    };
}

function makeConcentric(): Pattern {
    return {
        id: "Concentric",
        label: "Concentric",
        homes(s) {
            const n = s.count;
            const w = s.width;
            const h = s.height;
            const cx = w * 0.5;
            const cy = h * 0.5;
            const reach = Math.min(w, h) * 0.5;
            // Allocate rings so the count per ring grows with r while still
            // feeling denser at the centre.
            const rings = Math.max(6, Math.round(Math.sqrt(n) * 1.1));
            const slots: number[] = [];
            let assigned = 0;
            for (let r = 0; r < rings; r++) {
                const factor = 0.7 + 0.6 * ((r / (rings - 1)) || 0);
                const slot = Math.round(
                    ((r + 1) * n) / (rings * ((rings + 1) / 2)) * factor,
                );
                slots.push(slot);
                assigned += slot;
            }
            let knock = n - assigned;
            let rr = 0;
            while (knock > 0) {
                slots[rr] += 1;
                rr = (rr + 1) % rings;
                knock--;
            }

            let next = 0;
            for (let ring = 0; ring < rings && next < n; ring++) {
                const count = Math.min(slots[ring], n - next);
                const r = Math.sqrt((ring + 0.5) / rings) * reach;
                for (let j = 0; j < count; j++) {
                    const ang = (j / Math.max(1, count)) * TAU + ring * 0.27;
                    s.ix[next] = cx + Math.cos(ang) * r;
                    s.iy[next] = cy + Math.sin(ang) * r;
                    next++;
                }
            }
            for (; next < n; next++) {
                const ang = (next / n) * TAU;
                s.ix[next] = cx + Math.cos(ang) * reach;
                s.iy[next] = cy + Math.sin(ang) * reach;
            }
        },
        impulse(s, ctx) {
            const { x, y, vx, vy, phase, count } = s;
            const { random, reach } = ctx;
            const cx = s.centerX || s.width * 0.5;
            const cy = s.centerY || s.height * 0.5;
            for (let i = 0; i < count; i++) {
                const dx = x[i] - cx;
                const dy = y[i] - cy;
                const d = Math.sqrt(dx * dx + dy * dy) + 0.0001;
                // Tangential velocity around the centre; outer particles
                // travel faster — this is what gives the sense of depth.
                const orbitSpeed =
                    reach * 0.18 + d * 2.4 * (0.6 + phase[i] * 0.6);
                vx[i] = (-dy / d) * orbitSpeed + (random() - 0.5) * ctx.kick;
                vy[i] = (dx / d) * orbitSpeed + (random() - 0.5) * ctx.kick;
            }
        },
    };
}

function makeSpiral(): Pattern {
    return {
        id: "Spiral",
        label: "Spiral",
        homes(s) {
            const n = s.count;
            const cx = s.width * 0.5;
            const cy = s.height * 0.5;
            const reach = Math.min(s.width, s.height) * 0.48;
            const sqrtN = Math.sqrt(n);
            for (let i = 0; i < n; i++) {
                const ang = i * GOLDEN;
                const r = (Math.sqrt(i + 0.5) / sqrtN) * reach;
                s.ix[i] = cx + Math.cos(ang) * r;
                s.iy[i] = cy + Math.sin(ang) * r;
            }
        },
        impulse(s, ctx) {
            const { x, y, vx, vy, phase, count } = s;
            const { random, reach } = ctx;
            const cx = s.centerX || s.width * 0.5;
            const cy = s.centerY || s.height * 0.5;
            for (let i = 0; i < count; i++) {
                const dx = x[i] - cx;
                const dy = y[i] - cy;
                const d = Math.sqrt(dx * dx + dy * dy) + 0.0001;
                const speed = reach * (0.32 + phase[i] * 0.55);
                vx[i] = (-dy / d) * speed + (random() - 0.5) * ctx.kick * 0.7;
                vy[i] = (dx / d) * speed + (random() - 0.5) * ctx.kick * 0.7;
            }
        },
    };
}

function makeRadial(): Pattern {
    return {
        id: "Radial",
        label: "Radial",
        homes(s) {
            const n = s.count;
            const cx = s.width * 0.5;
            const cy = s.height * 0.5;
            const reach = Math.min(s.width, s.height) * 0.5;
            const rays = Math.max(8, Math.round(Math.sqrt(n)));
            const perRay = Math.floor(n / rays);
            const extra = n - perRay * rays;
            let next = 0;
            for (let ray = 0; ray < rays && next < n; ray++) {
                const c = perRay + (ray < extra ? 1 : 0);
                for (let j = 0; j < c && next < n; j++) {
                    const ang = (ray / rays) * TAU;
                    const r = (j / Math.max(1, c - 1)) * reach * 0.98;
                    s.ix[next] = cx + Math.cos(ang) * r;
                    s.iy[next] = cy + Math.sin(ang) * r;
                    next++;
                }
            }
        },
        impulse(s, ctx) {
            const { x, y, vx, vy, ix, iy, phase, count } = s;
            const { random, reach } = ctx;
            for (let i = 0; i < count; i++) {
                let dx = ix[i] - x[i];
                let dy = iy[i] - y[i];
                let d = Math.sqrt(dx * dx + dy * dy);
                if (d < 1) {
                    dx = Math.cos(phase[i] * TAU);
                    dy = Math.sin(phase[i] * TAU);
                    d = 1;
                }
                const nx = dx / d;
                const ny = dy / d;
                const speed = reach * (0.45 + phase[i] * 0.55);
                vx[i] = nx * speed + (random() - 0.5) * ctx.kick * 0.6;
                vy[i] = ny * speed + (random() - 0.5) * ctx.kick * 0.6;
            }
        },
    };
}

function makeSwirl(): Pattern {
    return {
        id: "Swirl",
        label: "Swirl",
        homes(s) {
            const n = s.count;
            const cx = s.width * 0.5;
            const cy = s.height * 0.5;
            const reach = Math.min(s.width, s.height) * 0.5;
            const arms = 4;
            const perArm = Math.ceil(n / arms);
            for (let arm = 0; arm < arms; arm++) {
                for (let k = 0; k < perArm; k++) {
                    const i = arm * perArm + k;
                    if (i >= n) break;
                    const t = k / Math.max(1, perArm - 1);
                    const ang = arm * (TAU / arms) + t * Math.PI * 6;
                    const r = Math.pow(t, 0.85) * reach * 1.08;
                    s.ix[i] = cx + Math.cos(ang) * r;
                    s.iy[i] = cy + Math.sin(ang) * r;
                }
            }
        },
        impulse(s, ctx) {
            const { x, y, vx, vy, count } = s;
            const { reach, random } = ctx;
            const cx = s.centerX || s.width * 0.5;
            const cy = s.centerY || s.height * 0.5;
            for (let i = 0; i < count; i++) {
                const dx = x[i] - cx;
                const dy = y[i] - cy;
                const d = Math.sqrt(dx * dx + dy * dy) + 0.0001;
                const tanX = -dy / d;
                const tanY = dx / d;
                const inX = dx / d;
                const inY = dy / d;
                const speed = reach * 0.32;
                vx[i] =
                    tanX * speed +
                    inX * speed * 0.55 +
                    (random() - 0.5) * ctx.kick * 0.6;
                vy[i] =
                    tanY * speed +
                    inY * speed * 0.55 +
                    (random() - 0.5) * ctx.kick * 0.6;
            }
        },
    };
}

function makeShards(): Pattern {
    return {
        id: "Shards",
        label: "Shards",
        homes(s) {
            const n = s.count;
            const w = s.width;
            const h = s.height;
            const mx = Math.max(4, w * 0.01);
            const my = Math.max(4, h * 0.01);
            const W = w - mx * 2;
            const H = h - my * 2;
            const rows = Math.max(1, Math.round(Math.sqrt((n * H) / W)));
            const cols = Math.max(1, Math.ceil(n / rows));
            const cellW = W / cols;
            const cellH = H / rows;
            const phase = s.phase;
            for (let i = 0; i < n; i++) {
                const r = Math.floor(i / cols);
                const c = i - r * cols;
                const u = (c + 0.5) / cols;
                const v = (r + 0.5) / rows;
                // Stronger jitter because the lattice is rigid — we want
                // visible sub-cell offset so it doesn't read as a pixel grid.
                const jx = (phase[i] - 0.5) * cellW * 0.6;
                const jy = (phase[(i * 31) % n] - 0.5) * cellH * 0.6;
                s.ix[i] = mx + u * W + jx;
                s.iy[i] = my + v * H + jy;
            }
        },
        impulse(s, ctx) {
            const { vx, vy, phase, count } = s;
            const { random, reach } = ctx;
            for (let i = 0; i < count; i++) {
                const ang = phase[i] * TAU;
                const speed = reach * 0.18;
                vx[i] = Math.cos(ang) * speed + (random() - 0.5) * ctx.kick;
                vy[i] = Math.sin(ang * 1.7) * speed + (random() - 0.5) * ctx.kick;
            }
        },
    };
}

const PATTERNS: Pattern[] = [
    makeFree(),
    makeConcentric(),
    makeSpiral(),
    makeRadial(),
    makeSwirl(),
    makeShards(),
];

/** Apply the recent pointer-flick velocity as inertial push to every
 *  particle's velocity. Called after the pattern's impulse so a quick
 *  swiped scatter flings the cloud in the direction the user flicked. */
function addSwipeInertia(s: ParticleSwarm): void {
    const swipeVx = s.pointerVx;
    const swipeVy = s.pointerVy;

    // Consume the flick: a swipe should colour exactly one burst, not every
    // later scatter until the pointer happens to move again.
    s.pointerVx = 0;
    s.pointerVy = 0;

    const mag = Math.sqrt(swipeVx * swipeVx + swipeVy * swipeVy);
    if (mag <= 350) return;
    const factor = Math.min(mag / 800, 3);
    const { vx, vy, count } = s;
    for (let i = 0; i < count; i++) {
        vx[i] += swipeVx * factor * 0.06;
        vy[i] += swipeVy * factor * 0.06;
    }
}

/** Rotate, scale, and push the whole velocity field by this burst's random
 *  signature. Applied once after the pattern impulse so every pattern gets
 *  per-burst variety without duplicating the shaping code six times. */
function shapeBurst(s: ParticleSwarm): void {
    const { vx, vy, count } = s;
    const cos = Math.cos(s.scatterAngle);
    const sin = Math.sin(s.scatterAngle);
    const reach = Math.hypot(s.width, s.height);
    const windX = s.scatterWindX * reach;
    const windY = s.scatterWindY * reach;
    const speed = s.scatterSpeed;

    for (let i = 0; i < count; i++) {
        const px = vx[i];
        const py = vy[i];
        vx[i] = (px * cos - py * sin) * speed + windX;
        vy[i] = (px * sin + py * cos) * speed + windY;
    }
}

export function installPatterns(T: typeof ParticleSwarm): void {
    T.prototype.currentPatternMode = function (this: ParticleSwarm): number {
        const idx = this.pattern;
        if (idx < 0) return 0;
        if (idx >= PATTERNS.length) return PATTERNS.length - 1;
        return idx;
    };

    T.prototype.currentPatternName = function (this: ParticleSwarm): string {
        return PATTERNS[this.currentPatternMode()].id;
    };

    T.prototype.updateIdleTargets = function (this: ParticleSwarm): void {
        if (this.count === 0) return;
        PATTERNS[this.currentPatternMode()].homes(this);
    };

    T.prototype.applyImpulse = function (this: ParticleSwarm): void {
        this.scatterPulse = 1;
        PATTERNS[this.currentPatternMode()].impulse(this, scatterCtx(this));
        shapeBurst(this);
        addSwipeInertia(this);
    };
}
