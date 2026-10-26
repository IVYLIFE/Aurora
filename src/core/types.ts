import type { ParticleSwarm } from "./engine";

export type RendererKind = "canvas2d" | "webgl";
export type RenderScale = number | "auto";
export type PointerMode = "attract" | "repel" | "whirlpool";

export interface PointerOptions {
    /** `attract` pulls particles toward the cursor; `repel` pushes them away. */
    mode?: PointerMode;
    /** Acceleration applied at the centre of the cursor, in px/s². */
    strength?: number;
    /** @deprecated Use `strength`. */
    repel?: number;
    /** Radius of influence, in CSS px. */
    radius?: number;
}

export interface SwarmState {
    held: boolean;
    latched: boolean;
    form: number;
}

export interface SwarmOptions {
    /** Particle budget. `auto` derives it from the canvas area and renderer. */
    count?: number | "auto";
    /** Initial renderer. Defaults to Canvas 2D; WebGL2 is used when requested. */
    renderer?: RendererKind;
    /** Maximum image edge used while sampling detail. 160–1400, default 640. */
    detail?: number;
    /** `auto` follows the device pixel ratio; a number sets an explicit DPR. */
    renderScale?: RenderScale;
    /** Multiplier for each particle's base dot size. */
    size?: number;
    /** Spring stiffness pulling a particle toward its image target. */
    spring?: number;
    /** Velocity damping (higher = settles faster, less wobble). */
    damping?: number;
    /** Idle drift acceleration when the swarm is not formed. */
    drift?: number;
    /** Motion trails. 1 = crisp frames, lower = longer trails. */
    trail?: number;
    /** CSS hex colour used to fade the canvas each frame. */
    background?: string;
    /** Maximum device pixel ratio used by the renderer. */
    maxDpr?: number;
    pointer?: PointerOptions;
    /** Automatically lowers the particle count if the frame rate drops. */
    autoQuality?: boolean;
    /** Initial scatter pattern. Pass a name (`"Free"`, `"Concentric"`, …)
     *  to pick a specific shape, or a 0–5 index. */
    pattern?: number | string;
    /** Initial Motion slider position (1..5). Picks the swarm behaviour:
     *  attract · repel · whirl · drift · vortex. */
    motion?: number;
    onReady?: (swarm: ParticleSwarm) => void;
    onState?: (state: SwarmState) => void;
    onQualityChange?: (count: number) => void;
    onRendererChange?: (kind: RendererKind) => void;
}

export type ImageInput =
    string | Blob | HTMLImageElement | ImageBitmap | HTMLCanvasElement | OffscreenCanvas;

export interface Insets {
    top: number;
    right: number;
    bottom: number;
    left: number;
}
