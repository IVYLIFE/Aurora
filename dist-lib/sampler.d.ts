/**
 * Image → particle targets.
 *
 * The image is decoded once, drawn to an offscreen canvas at a configurable
 * maximum edge, then every visible pixel becomes a candidate target. Keeping
 * the readback small (a few hundred px per side) is what makes re-sampling on
 * a Detail change cheap enough to feel instant.
 */
export interface ImageSamples {
    width: number;
    height: number;
    /** Normalised image-space coordinates in 0..1. */
    u: Float32Array;
    v: Float32Array;
    /** Packed 0xRRGGBB. */
    color: Uint32Array;
    count: number;
}
export declare function sampleImage(source: CanvasImageSource, srcWidth: number, srcHeight: number, maxEdge?: number): ImageSamples;
