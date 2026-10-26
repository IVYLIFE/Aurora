import type { Renderer } from "./renderer";
import type { RendererKind } from "../types";
/** Cheap feature test used by the engine before switching renderers. */
export declare function supportsWebGL2(): boolean;
export declare class WebGLRenderer implements Renderer {
    readonly kind: RendererKind;
    private readonly canvas;
    private readonly gl;
    private readonly bg;
    private readonly pointProgram;
    private readonly quadProgram;
    private readonly pointVao;
    private readonly quadVao;
    private readonly posBuffer;
    private readonly colorBuffer;
    private readonly quadBuffer;
    private readonly uRes;
    private readonly uDpr;
    private readonly uColor;
    private dpr;
    private cssWidth;
    private cssHeight;
    private count;
    private trail;
    private posData;
    private colorData;
    constructor(canvas: HTMLCanvasElement, background: string);
    resize(width: number, height: number, dpr: number): void;
    setParticles(colors: Uint32Array, _palette: string[], _buckets: Uint8Array, count: number): void;
    setTrail(trail: number): void;
    draw(x: Float32Array, y: Float32Array, sizes: Float32Array): void;
    destroy(): void;
}
