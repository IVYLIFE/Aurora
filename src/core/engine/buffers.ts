import type { ParticleSwarm } from "./index";
import { clamp, mulberry32 } from "../math";
import { MAX_COUNT, MIN_COUNT, R2_X, R2_Y } from "./constants";

/* ------------------------------------------------------------------ *
 *  Particle buffers: every position/velocity/target array lives here.*
 *  Reallocation preserves as much as possible of the existing state  *
 *  so swapping count doesn't reset every particle.                   *
 * ------------------------------------------------------------------ */

declare module "./index" {
    interface ParticleSwarm {
        resolveCount(): number;
        allocate(next: number, keepAuto?: boolean): void;
    }
}

export function installBuffers(T: typeof ParticleSwarm): void {
    T.prototype.resolveCount = function (this: ParticleSwarm): number {
        if (!this.autoCount) {
            if (typeof this.options.count === "number") {
                return clamp(Math.round(this.options.count), MIN_COUNT, MAX_COUNT);
            }
            return this.count || MIN_COUNT;
        }

        // Auto-budget per renderer: WebGL can run a dense cloud; Canvas 2D
        // needs a smaller, sparser pool to stay ≥ 90 fps on retina.
        const area = Math.max(1, this.width * this.height);
        if (this.renderer.kind === "webgl") {
            const lowEnd = (navigator.hardwareConcurrency || 8) <= 4;
            return clamp(
                Math.round(area / (lowEnd ? 16 : 3.5)),
                12000,
                lowEnd ? 90000 : 300000,
            );
        }
        return clamp(Math.round(area / 30), 6000, 55000);
    };

    T.prototype.allocate = function (
        this: ParticleSwarm,
        next: number,
        keepAuto = this.autoCount,
    ): void {
        const n = clamp(Math.round(next), MIN_COUNT, MAX_COUNT);
        const oldCount = this.count;
        const old = {
            x: this.x,
            y: this.y,
            vx: this.vx,
            vy: this.vy,
            tu: this.tu,
            tv: this.tv,
            iu: this.iu,
            iv: this.iv,
            bucket: this.bucket,
            colors: this.colors,
            phase: this.phase,
            baseSizes: this.baseSizes,
        };

        this.x = new Float32Array(n);
        this.y = new Float32Array(n);
        this.vx = new Float32Array(n);
        this.vy = new Float32Array(n);
        this.tx = new Float32Array(n);
        this.ty = new Float32Array(n);
        this.tu = new Float32Array(n);
        this.tv = new Float32Array(n);
        this.ix = new Float32Array(n);
        this.iy = new Float32Array(n);
        this.iu = new Float32Array(n);
        this.iv = new Float32Array(n);
        this.bucket = new Uint8Array(n);
        this.colors = new Uint32Array(n);
        this.phase = new Float32Array(n);
        this.baseSizes = new Float32Array(n);
        this.sizes = new Float32Array(n);

        const random = mulberry32(0x517cc1b7 ^ n);
        const keep = Math.min(oldCount, n);
        const dense = this.renderer.kind === "webgl";
        const spread = dense ? 1.4 : 1.25;

        for (let i = 0; i < n; i++) {
            // R2 low-discrepancy sequence: an even but organic home position
            // for every particle. This is what makes the scattered swarm
            // cover the whole canvas uniformly instead of clumping in the
            // middle.
            const iu = (i * R2_X + 0.31) % 1;
            const iv = (i * R2_Y + 0.57) % 1;
            this.iu[i] = iu;
            this.iv[i] = iv;

            if (i < keep && oldCount > 0) {
                this.x[i] = old.x[i];
                this.y[i] = old.y[i];
                this.vx[i] = old.vx[i];
                this.vy[i] = old.vy[i];
                this.tu[i] = old.tu[i];
                this.tv[i] = old.tv[i];
                this.bucket[i] = old.bucket[i];
                this.colors[i] = old.colors[i];
                this.phase[i] = old.phase[i];
                this.baseSizes[i] = old.baseSizes[i];
                this.ix[i] = old.iu[i] * this.width;
                this.iy[i] = old.iv[i] * this.height;
                this.iu[i] = old.iu[i];
                this.iv[i] = old.iv[i];
            } else {
                this.x[i] = iu * this.width;
                this.y[i] = iv * this.height;
                this.vx[i] = (random() - 0.5) * 20;
                this.vy[i] = (random() - 0.5) * 20;
                this.phase[i] = random();
                // Sizes are deliberately varied: a mono-size cloud reads as a
                // digital grid, a mixed one reads as depth.
                this.baseSizes[i] = spread + random() * (dense ? 1.5 : 1.75);
                this.ix[i] = this.x[i];
                this.iy[i] = this.y[i];
            }
            this.tx[i] = this.x[i];
            this.ty[i] = this.y[i];
            this.sizes[i] = this.baseSizes[i] * this.sizeScale;
        }

        this.count = n;
        this.autoCount = keepAuto;
        this.updateIdleTargets();
    };
}
