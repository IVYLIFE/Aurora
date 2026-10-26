import type { RendererKind } from "../types";

/**
 * Renderer contract. The Canvas 2D implementation is the fallback; the WebGL
 * points renderer handles the high-fidelity particle counts.
 */
export interface Renderer {
    readonly kind: RendererKind;
    resize(width: number, height: number, dpr: number): void;
    setParticles(colors: Uint32Array, palette: string[], buckets: Uint8Array, count: number): void;
    setTrail(trail: number): void;
    draw(x: Float32Array, y: Float32Array, sizes: Float32Array): void;
    destroy(): void;
}
