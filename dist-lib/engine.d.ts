import type { ImageInput, RendererKind, SwarmOptions } from "./types";
/**
 * ParticleSwarm
 *
 * A fixed pool of particles springs toward pixel targets sampled from an image.
 * Hold to pull the swarm into the image, release to let it dissolve into drifts.
 * All hot-path state lives in typed arrays and the update loop allocates nothing.
 */
export declare class ParticleSwarm {
    private readonly options;
    private readonly container;
    private readonly background;
    private readonly insets;
    private stage;
    private renderer;
    private width;
    private height;
    private centerX;
    private centerY;
    private count;
    private x;
    private y;
    private vx;
    private vy;
    private tx;
    private ty;
    private tu;
    private tv;
    private ix;
    private iy;
    private iu;
    private iv;
    private bucket;
    private colors;
    private phase;
    private baseSizes;
    private sizes;
    private samples;
    private sampleOrder;
    private image;
    private imageToken;
    private detail;
    private renderScale;
    private sizeScale;
    private spring;
    private damping;
    private drift;
    private pointerStrength;
    private pointerRadius;
    private pointerMode;
    private trail;
    private autoQuality;
    private autoCount;
    private readonly maxDpr;
    private held;
    private latched;
    private formWeight;
    private scatterPulse;
    private scatterSeed;
    private scatterSwirl;
    private scatterSpeedScale;
    private formSeed;
    private pointerActive;
    private pointerX;
    private pointerY;
    private elapsed;
    private accumulator;
    private lastTime;
    private lastQualityCheck;
    private degradeSteps;
    private fps;
    private raf;
    private running;
    private visible;
    private inView;
    private destroyed;
    private bound;
    private readonly observer;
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
     * Form the image. Every press uses a new random seed so the particle↔sample
     * pairing — and therefore the formation path — looks different each time.
     */
    form(): void;
    /**
     * Scatter immediately, regardless of the current state. Every call uses a
     * fresh random seed, swirl angle, and speed scale so two consecutive
     * scatters never look the same.
     */
    scatter(): void;
    setHeld(held: boolean): void;
    setInsets(top: number, right: number, bottom: number, left: number): void;
    resize(width: number, height: number): void;
    destroy(): void;
    private dpr;
    private createCanvas;
    private createRenderer;
    private bindStage;
    private unbindStage;
    private applySamples;
    private layoutTargets;
    private resolveCount;
    private allocate;
    /** Recompute pixel-space home positions after a resize. */
    private updateIdleTargets;
    private update;
    private applyImpulse;
    private tick;
    private start;
    private pause;
    private syncRunning;
    private emitState;
    private updatePointer;
    private onPointerDown;
    private onPointerMove;
    private onPointerUp;
    private onWindowPointerUp;
    private onPointerLeave;
    private onVisibilityChange;
}
