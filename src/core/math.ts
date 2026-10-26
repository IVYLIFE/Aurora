export const clamp = (v: number, min: number, max: number): number =>
    v < min ? min : v > max ? max : v;

/** Deterministic RNG so a given image always samples the same way. */
export function mulberry32(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function part1by1(n: number): number {
    n = (n | (n << 8)) & 0x00ff00ff;
    n = (n | (n << 4)) & 0x0f0f0f0f;
    n = (n | (n << 2)) & 0x33333333;
    n = (n | (n << 1)) & 0x55555555;
    return n;
}

/**
 * Morton (Z-order) key for a point in 0..1 space.
 * Sorting particles and targets by this key makes morphs travel coherently
 * instead of crossing over each other randomly.
 */
export function mortonKey(x: number, y: number): number {
    const xi = clamp(Math.round(x * 255), 0, 255);
    const yi = clamp(Math.round(y * 255), 0, 255);
    return (part1by1(xi) << 1) | part1by1(yi);
}

const KEY_BUCKETS = 65536;

/**
 * Stable counting sort over 16-bit Morton keys.
 *
 * A comparator sort at 100k+ particles costs ~3M comparisons and drops frames
 * while an image loads. Keys are only 16-bit, so a linear counting sort is both
 * faster and allocation-light.
 */
export function sortIndicesByKeys(keys: Uint32Array, count: number): Uint32Array {
    const positions = new Uint32Array(KEY_BUCKETS + 1);
    for (let i = 0; i < count; i++) positions[keys[i] & 0xffff]++;

    let sum = 0;
    for (let k = 0; k < KEY_BUCKETS; k++) {
        const n = positions[k];
        positions[k] = sum;
        sum += n;
    }
    positions[KEY_BUCKETS] = sum;

    const order = new Uint32Array(count);
    for (let i = 0; i < count; i++) {
        order[positions[keys[i] & 0xffff]++] = i;
    }
    return order;
}

export function hexColor(rgb: number): string {
    return "#" + (rgb & 0xffffff).toString(16).padStart(6, "0");
}

export interface Palette {
    /** Packed 0xRRGGBB colours, largest cluster first. */
    colors: number[];
    /** Palette index for every sampled pixel. */
    sampleIndex: Uint8Array;
}

/**
 * Fast colour quantisation: bucket the image into a 4×4×4 histogram, keep the
 * most populated buckets, then snap every sample to its nearest bucket colour.
 * This keeps the 2D renderer down to ~20 batched draw calls per frame.
 */
export function buildPalette(samples: Uint32Array, maxColors = 28): Palette {
    const bins = new Map<number, { n: number; r: number; g: number; b: number }>();

    for (let i = 0; i < samples.length; i++) {
        const c = samples[i];
        const r = (c >> 16) & 255;
        const g = (c >> 8) & 255;
        const b = c & 255;
        const key = ((r * 5) >> 8) * 25 + ((g * 5) >> 8) * 5 + ((b * 5) >> 8);
        const bin = bins.get(key);
        if (bin) {
            bin.n++;
            bin.r += r;
            bin.g += g;
            bin.b += b;
        } else {
            bins.set(key, { n: 1, r, g, b });
        }
    }

    const colors = [...bins.values()]
        .sort((a, b) => b.n - a.n)
        .slice(0, maxColors)
        .map((bin) => {
            const r = Math.round(bin.r / bin.n);
            const g = Math.round(bin.g / bin.n);
            const b = Math.round(bin.b / bin.n);
            return (r << 16) | (g << 8) | b;
        });

    if (colors.length === 0) {
        return { colors: [0xffffff], sampleIndex: new Uint8Array(samples.length) };
    }

    const sampleIndex = new Uint8Array(samples.length);
    for (let i = 0; i < samples.length; i++) {
        const c = samples[i];
        const r = (c >> 16) & 255;
        const g = (c >> 8) & 255;
        const b = c & 255;
        let best = 0;
        let bestDist = Infinity;
        for (let p = 0; p < colors.length; p++) {
            const pc = colors[p];
            const dr = r - ((pc >> 16) & 255);
            const dg = g - ((pc >> 8) & 255);
            const db = b - (pc & 255);
            const d = dr * dr + dg * dg + db * db;
            if (d < bestDist) {
                bestDist = d;
                best = p;
            }
        }
        sampleIndex[i] = best;
    }

    return { colors, sampleIndex };
}
