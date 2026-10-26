import type { ParticleSwarm } from "./index";
import { mulberry32 } from "../math";
import {
    FORM_EPSILON,
    FORM_RATE_IN,
    FORM_RATE_OUT,
    HOME_PULSE_DAMPING,
    IDLE_SPRING,
    MAX_SPEED_SQ,
    SCATTER_PULSE_DECAY,
    SCATTER_SPRING,
    SPEED_CAP,
} from "./constants";

/* ------------------------------------------------------------------ *
 *  Per-step physics. The inner loop allocates nothing — every        *
 *  position, velocity, target, and palette index lives in typed      *
 *  arrays owned by the class.                                         *
 * ------------------------------------------------------------------ */

declare module "./index" {
    interface ParticleSwarm {
        update(dt: number): void;
        applyImpulse(): void;
    }
}

export function installPhysics(T: typeof ParticleSwarm): void {
    T.prototype.update = function (this: ParticleSwarm, dt: number): void {
        this.elapsed += dt;

        const goal = this.held || this.latched ? 1 : 0;
        // Snap INTO the image quickly, but let go just as quickly so
        // releasing the hold does not leave a ghost of the image hanging
        // around.
        const rate = goal > this.formWeight ? FORM_RATE_IN : FORM_RATE_OUT;
        this.formWeight += (goal - this.formWeight) * (1 - Math.exp(-rate * dt));
        if (Math.abs(goal - this.formWeight) < FORM_EPSILON) this.formWeight = goal;

        // Transient boost applied by a scatter, fading over roughly a
        // second.
        this.scatterPulse *= Math.exp(-SCATTER_PULSE_DECAY * dt);
        if (this.scatterPulse < 0.002) this.scatterPulse = 0;

        const { x, y, vx, vy, tx, ty, ix, iy, phase } = this;
        const n = this.count;
        const fw = this.formWeight;
        const free = 1 - fw;
        const spring = this.spring;
        // Heavy damping while formed (critically damped, no wobble) and much
        // lighter damping while loose so the swarm can actually travel.
        const pulse = this.scatterPulse * free;
        const dampRate = this.damping * (0.14 + 0.86 * fw) + HOME_PULSE_DAMPING * pulse;
        const damp = Math.exp(-dampRate * dt);
        const drift = this.drift * free;
        // Right after a scatter the home spring is boosted briefly, so the
        // swarm reaches an even, full-canvas spread in about a second
        // instead of slowly leaking out of the old silhouette.
        const idleSpring = (IDLE_SPRING + SCATTER_SPRING * pulse) * free;
        const time = this.elapsed;
        const w = this.width;
        const h = this.height;
        // Pointer-driven effects are gated by whether the cursor is currently
        // active and the swarm is loose. attract / repel use a radial vector
        // (inward / outward), whirl uses a tangential vector around the
        // *pointer* with a small inward bias — i.e. hovering near a cluster
        // makes it spiral into your cursor; nothing moves when you aren't
        // pointing at the canvas.
        const motion = this.currentMotionMode();
        const cursorOn =
            this.pointerActive &&
            this.pointerStrength > 0 &&
            !this.held &&
            free > 0.01;
        const px = this.pointerX;
        const py = this.pointerY;
        const radius = this.pointerRadius;
        const radius2 = radius * radius;
        // The pointer only has a grip while the swarm is loose. Once the
        // image is formed, hovering must not nudge or "shake" it.
        const strength = this.pointerStrength * free * free;

        for (let i = 0; i < n; i++) {
            let ax = (tx[i] - x[i]) * spring * fw;
            let ay = (ty[i] - y[i]) * spring * fw;

            if (free > 0.001) {
                // Every particle has its own home position in a uniform
                // low-discrepancy field. A gentle spring plus a per-particle
                // wander keeps the loose swarm evenly distributed and alive,
                // without a visible image ghost.
                const pull = idleSpring * (0.5 + phase[i] * 1.1);
                ax += (ix[i] - x[i]) * pull;
                ay += (iy[i] - y[i]) * pull;

                if (drift > 0.001) {
                    const ph = phase[i] * Math.PI * 2;
                    const amp = drift * (0.55 + phase[i] * 0.9);
                    const freq = 0.55 + phase[i] * 0.55;
                    ax += Math.cos(time * freq + ph) * amp;
                    ay += Math.sin(time * (freq * 0.78) + ph * 1.7) * amp;
                }

                if (x[i] < 18) ax += (18 - x[i]) * 6 * free;
                else if (x[i] > w - 18) ax -= (x[i] - (w - 18)) * 6 * free;
                if (y[i] < 18) ay += (18 - y[i]) * 6 * free;
                else if (y[i] > h - 18) ay -= (y[i] - (h - 18)) * 6 * free;
            }

            if (cursorOn) {
                const dx = px - x[i];
                const dy = py - y[i];
                const d2 = dx * dx + dy * dy;
                if (d2 < radius2) {
                    const d = Math.sqrt(d2) + 0.0001;
                    const falloff = 1 - d / radius;
                    const force = falloff * falloff * strength;
                    if (motion === 0) {
                        // attract — pull toward pointer.
                        ax += (dx / d) * force;
                        ay += (dy / d) * force;
                    } else if (motion === 1) {
                        // repel — push away from pointer.
                        ax -= (dx / d) * force;
                        ay -= (dy / d) * force;
                    } else if (motion === 2) {
                        // whirl — local tangential around *pointer* with a
                        // mild inward bias so the swirl pulls inward.
                        ax += (-dy / d) * force + (dx / d) * force * 0.25;
                        ay += (dx / d) * force + (dy / d) * force * 0.25;
                    }
                }
            }

            let nvx = (vx[i] + ax * dt) * damp;
            let nvy = (vy[i] + ay * dt) * damp;

            const speed2 = nvx * nvx + nvy * nvy;
            if (speed2 > MAX_SPEED_SQ) {
                const scale = SPEED_CAP / Math.sqrt(speed2);
                nvx *= scale;
                nvy *= scale;
            }

            vx[i] = nvx;
            vy[i] = nvy;
            x[i] += nvx * dt;
            y[i] += nvy * dt;
        }
    };

    T.prototype.applyImpulse = function (this: ParticleSwarm): void {
        const { x, y, vx, vy, ix, iy, phase } = this;
        const n = this.count;
        const cx = this.centerX || this.width * 0.5;
        const cy = this.centerY || this.height * 0.5;
        const reach = Math.max(this.width, this.height);

        this.scatterPulse = 1;

        // Each call reseeds every per-particle random kick, so the burst
        // shape, direction, and clockwise / counter-clockwise swirl are
        // non-deterministic.
        const random = mulberry32(this.scatterSeed || 0xc0ffee);
        const globalSwirl = this.scatterSwirl;
        const speedScale = this.scatterSpeedScale;
        const kick = reach * 0.18;

        // Pointer inertia: the most recent pointer velocity is layered onto
        // every particle's burst. A fast swipe flings the swarm in that
        // direction; a slow release barely nudges it.
        const inertiaX = this.pointerVx * 0.7;
        const inertiaY = this.pointerVy * 0.7;
        // Consume the inertia so the next scatter starts from zero unless
        // the user keeps moving the cursor.
        this.pointerVx = 0;
        this.pointerVy = 0;

        for (let i = 0; i < n; i++) {
            // Aim each particle at its own uniform home position, plus a
            // push away from the image centre. The blend guarantees a burst
            // that fills the whole canvas instead of lingering in the old
            // silhouette.
            let dx = (ix[i] - x[i]) * 0.8 + (x[i] - cx) * 0.55;
            let dy = (iy[i] - y[i]) * 0.8 + (y[i] - cy) * 0.55;

            let d = Math.sqrt(dx * dx + dy * dy);
            if (d < 1) {
                const a = random() * Math.PI * 2;
                dx = Math.cos(a);
                dy = Math.sin(a);
                d = 1;
            }

            const nx = dx / d;
            const ny = dy / d;
            // Speeds are intentionally unequal: fast outliers lead, slow ones
            // trail.
            const speed = reach * (0.5 + phase[i] * 0.7) * speedScale;
            const swirl = (phase[i] - 0.5) * 0.8 + globalSwirl * phase[i];
            const jitter = (random() - 0.5) * kick;

            vx[i] = nx * speed - ny * speed * swirl + jitter + inertiaX;
            vy[i] = ny * speed + nx * speed * swirl + (random() - 0.5) * kick + inertiaY;
        }
    };
}
