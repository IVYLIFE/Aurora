import type { Renderer } from "../renderers/renderer";
import { type ImageSamples } from "../sampler";
import type { ImageInput, Insets, RendererKind, SwarmOptions } from "../types";
import { type ResolvedImage } from "./internals";
import "./buffers";
import "./sampling";
import "./physics";
import "./renderer";
import "./lifecycle";
import "./interaction";
import "./patterns";
import "./motion";
import "./buffers";
import "./sampling";
import "./physics";
import "./renderer";
import "./lifecycle";
import "./interaction";
/**
 * ParticleSwarm
 *
 * A fixed pool of particles springs toward pixel targets sampled from an
 * image. Hold to pull the swarm into the image, release to let it dissolve
 * into drifts. All hot-path state lives in typed arrays and the update
 * loop allocates nothing.
 *
 * This file owns the class skeleton (fields, constructor, getters, public
 * API). The clean-up behavior is split across mixins in the same folder:
 *   • buffers.ts     — particle memory layout, auto-count
 *   • sampling.ts    — image → particle pairing
 *   • physics.ts     — per-step integration, scatter impulse
 *   • renderer.ts    — Canvas 2D / WebGL wiring + DPR policy
 *   • lifecycle.ts   — RAF loop, visibility, auto quality, teardown
 *   • interaction.ts — pointer events, window listeners
 */
export declare class ParticleSwarm {
    protected readonly options: SwarmOptions;
    protected readonly container: HTMLElement;
    protected readonly background: string;
    protected readonly insets: Insets;
    protected stage: HTMLCanvasElement;
    protected renderer: Renderer;
    width: number;
    height: number;
    centerX: number;
    centerY: number;
    count: number;
    x: Float32Array<ArrayBuffer>;
    y: Float32Array<ArrayBuffer>;
    vx: Float32Array<ArrayBuffer>;
    vy: Float32Array<ArrayBuffer>;
    protected tx: Float32Array<ArrayBuffer>;
    protected ty: Float32Array<ArrayBuffer>;
    protected tu: Float32Array<ArrayBuffer>;
    protected tv: Float32Array<ArrayBuffer>;
    ix: Float32Array<ArrayBuffer>;
    iy: Float32Array<ArrayBuffer>;
    protected iu: Float32Array<ArrayBuffer>;
    protected iv: Float32Array<ArrayBuffer>;
    bucket: Uint8Array<ArrayBuffer>;
    colors: Uint32Array<ArrayBuffer>;
    phase: Float32Array<ArrayBuffer>;
    baseSizes: Float32Array<ArrayBuffer>;
    sizes: Float32Array<ArrayBuffer>;
    protected samples: ImageSamples | null;
    protected sampleOrder: Uint32Array | null;
    protected image: ResolvedImage | null;
    protected imageToken: number;
    protected detail: number;
    protected renderScale: number | "auto";
    protected sizeScale: number;
    protected spring: number;
    protected damping: number;
    protected drift: number;
    protected pointerStrength: number;
    protected pointerRadius: number;
    pointerMode: "attract" | "repel" | "whirlpool";
    protected trail: number;
    protected autoQuality: boolean;
    protected autoCount: boolean;
    protected readonly maxDpr: number;
    /** 0..PATTERN_COUNT-1; selects which scatter shape `updateIdleTargets`
     *  and `applyImpulse` use. The slider in the dock exposes names. */
    pattern: number;
    protected held: boolean;
    protected latched: boolean;
    protected formWeight: number;
    protected scatterPulse: number;
    scatterSeed: number;
    protected scatterSwirl: number;
    protected scatterSpeedScale: number;
    protected formSeed: number;
    protected pointerActive: boolean;
    protected pointerX: number;
    protected pointerY: number;
    pointerVx: number;
    pointerVy: number;
    pointerLastX: number;
    pointerLastY: number;
    pointerLastT: number;
    /** 0–1 slider position. Snapped to one of MOTION_COUNT discrete shapes. */
    protected motion: number;
    protected elapsed: number;
    protected accumulator: number;
    protected lastTime: number;
    protected lastQualityCheck: number;
    protected degradeSteps: number;
    protected fps: number;
    protected raf: number;
    protected running: boolean;
    protected visible: boolean;
    protected inView: boolean;
    protected destroyed: boolean;
    protected bound: boolean;
    protected readonly observer: IntersectionObserver;
    protected readonly stageEvents: {
        down: (event: PointerEvent) => void;
        move: (event: PointerEvent) => void;
        up: (event: PointerEvent) => void;
        leave: () => void;
    };
    protected readonly windowEvents: {
        pointerUp: () => void;
        visibility: () => void;
    };
    constructor(host: HTMLElement, options?: SwarmOptions);
    get canvas(): HTMLCanvasElement;
    get rendererKind(): RendererKind;
    get particleCount(): number;
    get detailEdge(): number;
    get isHeld(): boolean;
    get isLatched(): boolean;
    get isReady(): boolean;
    getFps(): number;
    getRenderScale(): number | "auto";
    /** Swap renderers in place. Returns false when WebGL2 is unavailable. */
    setRenderer(kind: RendererKind): boolean;
    setImage(input: ImageInput): Promise<void>;
    setCount(next: number): number;
    /** Ask the engine to re-derive a particle budget from the canvas area. */
    setAutoCount(): number;
    /** Re-sample the current image at a new maximum edge length. */
    setDetail(edge: number): number;
    /** `auto` follows the device pixel ratio; a number is an explicit DPR. */
    setRenderScale(scale: number | "auto"): void;
    setParticleSize(scale: number): void;
    setSpring(value: number): void;
    setDamping(value: number): void;
    setDrift(value: number): void;
    setPointerMode(mode: "attract" | "repel"): void;
    setPointerStrength(value: number): void;
    /** Back-compat alias for `setPointerStrength`. */
    setRepel(value: number): void;
    setTrail(value: number): void;
    setAutoQuality(enabled: boolean): void;
    /**
     * Switch between ordered scatter shapes. Accepts either a numeric
     * index (0..PATTERN_COUNT-1) or a pattern name (`"Free"`,
     * `"Concentric"`, …).
     */
    setPattern(value: number | string): string;
    /**
     * Pick the swarm behaviour on top of the pattern: attract / repel /
     * whirl / drift / vortex. The pointer is consulted only for attract
     * and repel; the others apply their own field.
     */
    setMotion(value: number): number;
    /**
     * Form the image. Every press uses a new random seed so the
     * particle↔sample pairing — and therefore the formation path — looks
     * different each time.
     */
    form(): void;
    /**
     * Scatter immediately, regardless of the current state. Every call uses
     * a fresh random seed, swirl angle, and speed scale so two consecutive
     * scatters never look the same.
     */
    scatter(): void;
    setHeld(held: boolean): void;
    setInsets(top: number, right: number, bottom: number, left: number): void;
    resize(width: number, height: number): void;
}
