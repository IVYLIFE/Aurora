import type { ParticleSwarm } from "./index";
import {
    buildPalette,
    clamp,
    hexColor,
    mortonKey,
    mulberry32,
    sortIndicesByKeys,
    type Palette,
} from "../math";

/* ------------------------------------------------------------------ *
 *  Image → particle pairing. Each call to `applySamples()` pairs      *
 *  every particle with one source sample using a Morton-order sweep.  *
 *  `form()` calls it with a fresh seed so the pairing looks different *
 *  every time the user re-converges into the image.                  *
 * ------------------------------------------------------------------ */

declare module "./index" {
    interface ParticleSwarm {
        applySamples(seed?: number): void;
        layoutTargets(): void;
        updateIdleTargets(): void;
    }
}

export function installSampling(T: typeof ParticleSwarm): void {
    T.prototype.applySamples = function (this: ParticleSwarm, seed = 0): void {
        const samples = this.samples;
        if (!samples || this.count === 0) return;

        const n = this.count;
        const m = samples.count;

        let palette: Palette | null = null;
        let paletteColors: string[] = [];
        if (this.renderer.kind === "canvas2d") {
            palette = buildPalette(samples.color, 28);
            paletteColors = palette.colors.map(hexColor);
        }

        // Single Morton sort of the source samples, cached. Cheap stratified
        // sampling that keeps coverage even (no clumps / no holes).
        if (!this.sampleOrder || this.sampleOrder.length !== m) {
            const keys = new Uint32Array(m);
            for (let i = 0; i < m; i++) keys[i] = mortonKey(samples.u[i], samples.v[i]);
            this.sampleOrder = sortIndicesByKeys(keys, m);
        }

        // `form()` passes a non-zero seed; we then shuffle the cached Morton
        // order so each particle picks a different sample than last time,
        // producing a visibly different convergence path.
        let order: Uint32Array = this.sampleOrder;
        if (seed) {
            const shuffled = Uint32Array.from(this.sampleOrder);
            const rnd = mulberry32(seed);
            for (let i = shuffled.length - 1; i > 0; i--) {
                const j = (rnd() * (i + 1)) | 0;
                const tmp = shuffled[i];
                shuffled[i] = shuffled[j];
                shuffled[j] = tmp;
            }
            order = shuffled;
        }

        const particleKeys = new Uint32Array(n);
        for (let i = 0; i < n; i++) {
            particleKeys[i] = mortonKey(
                clamp(this.x[i] / this.width, 0, 1),
                clamp(this.y[i] / this.height, 0, 1),
            );
        }
        const particleOrder = sortIndicesByKeys(particleKeys, n);

        const jitter = mulberry32(0xa5a5a5 ^ n);
        const dense = n >= m;
        const jitterU = (dense ? 0.7 : 0.35) / samples.width;
        const jitterV = (dense ? 0.7 : 0.35) / samples.height;
        // Jittered systematic sampling: an exact stride across Morton order
        // leaves visible vertical banding at high counts, while pure random
        // sampling clumps at low counts. A stride plus a random sub-step gets
        // both right.
        const step = m / n;

        for (let rank = 0; rank < n; rank++) {
            const p = particleOrder[rank];
            const pick = dense
                ? Math.min(m - 1, Math.floor((rank * m) / n))
                : Math.min(m - 1, Math.floor((rank + jitter()) * step));
            const s = order[pick];
            // A sub-pixel offset kills the rows/columns a raw pixel grid would
            // otherwise imprint on the swarm.
            this.tu[p] = samples.u[s] + (jitter() - 0.5) * jitterU;
            this.tv[p] = samples.v[s] + (jitter() - 0.5) * jitterV;
            this.colors[p] = samples.color[s];
            if (palette) this.bucket[p] = palette.sampleIndex[s];
        }

        this.layoutTargets();
        this.renderer.setParticles(this.colors, paletteColors, this.bucket, n);
    };

    T.prototype.layoutTargets = function (this: ParticleSwarm): void {
        const samples = this.samples;
        if (!samples) {
            this.tx.set(this.x);
            this.ty.set(this.y);
            return;
        }

        const availW = Math.max(1, this.width - this.insets.left - this.insets.right);
        const availH = Math.max(1, this.height - this.insets.top - this.insets.bottom);
        const scale = Math.min(availW / samples.width, availH / samples.height);
        const drawnW = samples.width * scale;
        const drawnH = samples.height * scale;
        const ox = this.insets.left + (availW - drawnW) / 2;
        const oy = this.insets.top + (availH - drawnH) / 2;

        this.centerX = ox + drawnW / 2;
        this.centerY = oy + drawnH / 2;

        for (let i = 0; i < this.count; i++) {
            this.tx[i] = ox + this.tu[i] * drawnW;
            this.ty[i] = oy + this.tv[i] * drawnH;
        }
    };

    T.prototype.updateIdleTargets = function (this: ParticleSwarm): void {
        const mx = Math.max(8, this.width * 0.02);
        const my = Math.max(8, this.height * 0.02);
        const w = this.width - mx * 2;
        const h = this.height - my * 2;
        for (let i = 0; i < this.count; i++) {
            this.ix[i] = mx + this.iu[i] * w;
            this.iy[i] = my + this.iv[i] * h;
        }
    };
}
