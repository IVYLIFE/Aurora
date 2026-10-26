import type { Renderer } from "./renderer";
import type { RendererKind } from "../types";
/**
 * Batched Canvas 2D fallback.
 *
 * Particles are grouped into palette buckets once per image, so a frame is
 * a small number of path fills per colour rather than tens of thousands of
 * calls. Dots are batched circles (`moveTo`+`arc`) — feather-light on
 * retina.
 */
export declare class Canvas2DRenderer implements Renderer {
    readonly kind: RendererKind;
    private readonly canvas;
    private readonly ctx;
    private readonly bg;
    private width;
    private height;
    private trail;
    private palette;
    private buckets;
    constructor(canvas: HTMLCanvasElement, background: string);
    resize(width: number, height: number, dpr: number): void;
    setParticles(_colors: Uint32Array, palette: string[], buckets: Uint8Array, count: number): void;
    setTrail(trail: number): void;
    draw(x: Float32Array, y: Float32Array, sizes: Float32Array): void;
    destroy(): void;
    private fillFull;
}
