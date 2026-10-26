export declare const clamp: (v: number, min: number, max: number) => number;
/** Deterministic RNG so a given image always samples the same way. */
export declare function mulberry32(seed: number): () => number;
/**
 * Morton (Z-order) key for a point in 0..1 space.
 * Sorting particles and targets by this key makes morphs travel coherently
 * instead of crossing over each other randomly.
 */
export declare function mortonKey(x: number, y: number): number;
/**
 * Stable counting sort over 16-bit Morton keys.
 *
 * A comparator sort at 100k+ particles costs ~3M comparisons and drops frames
 * while an image loads. Keys are only 16-bit, so a linear counting sort is both
 * faster and allocation-light.
 */
export declare function sortIndicesByKeys(keys: Uint32Array, count: number): Uint32Array;
export declare function hexColor(rgb: number): string;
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
export declare function buildPalette(samples: Uint32Array, maxColors?: number): Palette;
