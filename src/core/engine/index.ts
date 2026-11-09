import type { Renderer } from "../renderers/renderer";
import { supportsWebGL2 } from "../renderers/webgl";
import { clamp } from "../math";
import { sampleImage, type ImageSamples } from "../sampler";
import type { ImageInput, Insets, RendererKind, SwarmOptions } from "../types";
import { resolveContainer, resolveImage, type ResolvedImage } from "./internals";
import { installBuffers } from "./buffers";
import { installSampling } from "./sampling";
import { installPhysics } from "./physics";
import { installRenderer } from "./renderer";
import { installLifecycle } from "./lifecycle";
import { installInteraction } from "./interaction";
import { installPatterns, PATTERN_COUNT, PATTERN_NAMES } from "./patterns";
import { installMotion, MOTION_COUNT } from "./motion";

/* ------------------------------------------------------------------ *
 *  Pull every mixin's prototype extensions into the class. These      *
 *  imports are evaluated at module-load time, so `new ParticleSwarm` *
 *  always sees a fully-patched prototype.                             *
 * ------------------------------------------------------------------ */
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
export class ParticleSwarm {
    /* ------------------------------------------------------------- */
    /* Configuration & immutable state                                */
    /* ------------------------------------------------------------- */

    protected readonly options: SwarmOptions;
    protected readonly container: HTMLElement;
    protected readonly background: string;
    protected readonly insets: Insets = { top: 60, right: 24, bottom: 96, left: 24 };

    /* ------------------------------------------------------------- */
    /* Renderer                                                       */
    /* ------------------------------------------------------------- */

    protected stage: HTMLCanvasElement;
    protected renderer: Renderer;

    /* ------------------------------------------------------------- */
    /* Layout                                                          */
    /* ------------------------------------------------------------- */

    public width = 0;
    public height = 0;
    public centerX = 0;
    public centerY = 0;

    /* ------------------------------------------------------------- */
    /* Particle memory (typed arrays)                                  */
    /* ------------------------------------------------------------- */

    public count = 0;
    public x = new Float32Array(0);
    public y = new Float32Array(0);
    public vx = new Float32Array(0);
    public vy = new Float32Array(0);
    protected tx = new Float32Array(0);
    protected ty = new Float32Array(0);
    protected tu = new Float32Array(0);
    protected tv = new Float32Array(0);
    public ix = new Float32Array(0);
    public iy = new Float32Array(0);
    protected iu = new Float32Array(0);
    protected iv = new Float32Array(0);
    public bucket = new Uint8Array(0);
    public colors = new Uint32Array(0);
    public phase = new Float32Array(0);
    public baseSizes = new Float32Array(0);
    public sizes = new Float32Array(0);

    /* ------------------------------------------------------------- */
    /* Image / samples                                                 */
    /* ------------------------------------------------------------- */

    protected samples: ImageSamples | null = null;
    protected sampleOrder: Uint32Array | null = null;
    protected image: ResolvedImage | null = null;
    protected imageToken = 0;

    /* ------------------------------------------------------------- */
    /* Tuning knobs                                                    */
    /* ------------------------------------------------------------- */

    protected detail: number;
    protected renderScale: number | "auto";
    protected sizeScale: number;
    protected spring: number;
    protected damping: number;
    protected drift: number;
    protected pointerStrength: number;
    protected pointerRadius: number;
    public pointerMode: "attract" | "repel" | "whirlpool";
    protected trail: number;
    protected autoQuality: boolean;
    protected autoCount: boolean;
    protected readonly maxDpr: number;

    /** 0..PATTERN_COUNT-1; selects which scatter shape `updateIdleTargets`
     *  and `applyImpulse` use. The slider in the dock exposes names. */
    public pattern = 0;

    /* ------------------------------------------------------------- */
    /* Interaction state                                               */
    /* ------------------------------------------------------------- */

    protected held = false;
    protected latched = false;
    protected formWeight = 0;
    protected scatterPulse = 0;
    public scatterSeed = 0;
    /** Per-burst impulse shaping, re-rolled by `reseedScatter()`. */
    public scatterAngle = 0;
    public scatterWindX = 0;
    public scatterWindY = 0;
    public scatterSpeed = 1;
    protected formSeed = 0;

    protected pointerActive = false;
    protected pointerX = 0;
    protected pointerY = 0;
    public pointerVx = 0;
    public pointerVy = 0;
    public pointerLastX = 0;
    public pointerLastY = 0;
    public pointerLastT = 0;

    /** 0–1 slider position. Snapped to one of MOTION_COUNT discrete shapes. */
    protected motion = 0;

    /* ------------------------------------------------------------- */
    /* Loop state                                                      */
    /* ------------------------------------------------------------- */

    protected elapsed = 0;
    protected accumulator = 0;
    protected lastTime = 0;
    protected lastQualityCheck = 0;
    protected degradeSteps = 0;
    protected fps = 60;
    protected raf = 0;
    protected running = false;
    protected visible = true;
    protected inView = true;
    protected destroyed = false;
    protected bound = false;

    protected readonly observer: IntersectionObserver;

    /* ------------------------------------------------------------- */
    /* Bound event handlers (used by interaction.ts)                  */
    /* The arrows reference methods that live on the prototype and    */
    /* are populated by the mixin imports at the top of this file.    */
    /* ------------------------------------------------------------- */

    protected readonly stageEvents = {
        down: (event: PointerEvent): void => this.onPointerDown(event),
        move: (event: PointerEvent): void => this.onPointerMove(event),
        up: (event: PointerEvent): void => this.onPointerUp(event),
        leave: (): void => this.onPointerLeave(),
    };
    protected readonly windowEvents = {
        pointerUp: (): void => this.onWindowPointerUp(),
        visibility: (): void => this.onVisibilityChange(),
    };

    constructor(host: HTMLElement, options: SwarmOptions = {}) {
        this.options = options;
        this.container = resolveContainer(host);
        this.background = options.background ?? "#06080d";

        this.detail = clamp(options.detail ?? 640, 160, 1400);
        this.renderScale = options.renderScale ?? "auto";
        this.sizeScale = options.size ?? 1;
        this.spring = options.spring ?? 48;
        this.damping = options.damping ?? 13;
        this.drift = options.drift ?? 140;
        this.pointerMode = options.pointer?.mode ?? "attract";
        this.pointerStrength = options.pointer?.strength ?? options.pointer?.repel ?? 2200;
        this.pointerRadius = options.pointer?.radius ?? 160;
        this.trail = clamp(options.trail ?? 0.4, 0.04, 1);
        this.autoQuality = options.autoQuality ?? true;
        this.autoCount = options.count === undefined || options.count === "auto";
        this.maxDpr = options.maxDpr ?? 2;
        let patternIdx: number;
        if (typeof options.pattern === "string") {
            const found = PATTERN_NAMES.indexOf(options.pattern);
            patternIdx = found >= 0 ? found : 0;
        } else if (typeof options.pattern === "number") {
            patternIdx = Math.max(
                0,
                Math.min(PATTERN_COUNT - 1, Math.round(options.pattern)),
            );
        } else {
            patternIdx = 0;
        }
        this.pattern = patternIdx;

        const rawMotion = Math.max(
            1,
            Math.min(
                MOTION_COUNT,
                Math.round((options.motion ?? 1) * (MOTION_COUNT - 1)) + 1,
            ),
        );
        this.motion = (rawMotion - 1) / (MOTION_COUNT - 1);

        this.width = this.container.clientWidth || window.innerWidth;
        this.height = this.container.clientHeight || window.innerHeight;

        const kind: RendererKind =
            options.renderer === "webgl" && supportsWebGL2() ? "webgl" : "canvas2d";
        this.stage = this.createCanvas();
        this.renderer = this.createRenderer(kind);
        this.renderer.setTrail(this.trail);

        this.allocate(this.resolveCount());
        this.renderer.resize(this.width, this.height, this.dpr());
        this.layoutTargets();

        this.observer = new IntersectionObserver((entries) => {
            this.inView = entries[0]?.isIntersecting ?? true;
            this.syncRunning();
        });
        this.bindStage();

        window.addEventListener("pointerup", this.windowEvents.pointerUp);
        document.addEventListener("visibilitychange", this.windowEvents.visibility);

        this.start();
    }

    /* ------------------------------------------------------------- */
    /* Public getters                                                  */
    /* ------------------------------------------------------------- */

    get canvas(): HTMLCanvasElement {
        return this.stage;
    }

    get rendererKind(): RendererKind {
        return this.renderer.kind;
    }

    get particleCount(): number {
        return this.count;
    }

    get detailEdge(): number {
        return this.detail;
    }

    get isHeld(): boolean {
        return this.held;
    }

    get isLatched(): boolean {
        return this.latched;
    }

    get isReady(): boolean {
        return this.samples !== null;
    }

    getFps(): number {
        return this.fps;
    }

    getRenderScale(): number | "auto" {
        return this.renderScale;
    }

    /* ------------------------------------------------------------- */
    /* Public API                                                      */
    /* ------------------------------------------------------------- */

    /** Swap renderers in place. Returns false when WebGL2 is unavailable. */
    setRenderer(kind: RendererKind): boolean {
        if (this.destroyed) return false;
        if (kind === this.renderer.kind) return true;
        if (kind === "webgl" && !supportsWebGL2()) return false;

        this.unbindStage();
        const previousStage = this.stage;
        const previousRenderer = this.renderer;

        // Build the replacement canvas first and paint one frame into it
        // before dropping the old one. Removing first leaves the container
        // showing a blank frame, which reads as a flicker on swap.
        this.stage = this.createCanvas();
        this.renderer = this.createRenderer(kind);
        this.renderer.setTrail(this.trail);
        this.renderer.resize(this.width, this.height, this.dpr());

        if (this.autoCount) this.allocate(this.resolveCount());
        if (this.samples) {
            this.applySamples();
        } else {
            this.renderer.setParticles(new Uint32Array(0), [], new Uint8Array(0), 0);
        }
        this.paint();

        previousRenderer.destroy();
        previousStage.remove();

        this.bindStage();
        this.options.onRendererChange?.(kind);
        return true;
    }

    async setImage(input: ImageInput): Promise<void> {
        const token = ++this.imageToken;
        const resolved = await resolveImage(input);
        if (token !== this.imageToken || this.destroyed) {
            resolved.dispose();
            return;
        }

        let samples: ImageSamples;
        try {
            samples = sampleImage(resolved.source, resolved.width, resolved.height, this.detail);
        } catch (error) {
            resolved.dispose();
            throw error;
        }

        if (token !== this.imageToken || this.destroyed) {
            resolved.dispose();
            return;
        }

        const previous = this.image;
        this.image = resolved;
        previous?.dispose();

        this.samples = samples;
        this.sampleOrder = null;
        this.applySamples();
        this.options.onReady?.(this);
    }

    setCount(next: number): number {
        const target = clamp(Math.round(next), 1500, 300000);
        this.autoCount = false;
        if (target === this.count) return this.count;
        this.allocate(target);
        if (this.samples) this.applySamples();
        return this.count;
    }

    /** Ask the engine to re-derive a particle budget from the canvas area. */
    setAutoCount(): number {
        this.autoCount = true;
        const target = clamp(this.resolveCount(), 1500, 300000);
        if (target !== this.count) {
            this.allocate(target, true);
            if (this.samples) this.applySamples();
        }
        return this.count;
    }

    /** Re-sample the current image at a new maximum edge length. */
    setDetail(edge: number): number {
        this.detail = clamp(Math.round(edge), 160, 1400);
        if (this.image) {
            const samples = sampleImage(
                this.image.source,
                this.image.width,
                this.image.height,
                this.detail,
            );
            this.samples = samples;
            this.sampleOrder = null;
            this.applySamples();
        }
        return this.detail;
    }

    /** `auto` follows the device pixel ratio; a number is an explicit DPR. */
    setRenderScale(scale: number | "auto"): void {
        this.renderScale = scale === "auto" ? "auto" : clamp(scale, 0.5, 3);
        this.renderer.resize(this.width, this.height, this.dpr());
    }

    setParticleSize(scale: number): void {
        this.sizeScale = clamp(scale, 0.2, 4);
        for (let i = 0; i < this.count; i++) {
            this.sizes[i] = this.baseSizes[i] * this.sizeScale;
        }
    }

    setSpring(value: number): void {
        this.spring = clamp(value, 0, 400);
    }

    setDamping(value: number): void {
        this.damping = clamp(value, 0.2, 40);
    }

    setDrift(value: number): void {
        this.drift = clamp(value, 0, 2000);
    }

    setPointerMode(mode: "attract" | "repel"): void {
        this.pointerMode = mode;
    }

    setPointerStrength(value: number): void {
        this.pointerStrength = clamp(value, 0, 20000);
    }

    /** Back-compat alias for `setPointerStrength`. */
    setRepel(value: number): void {
        this.setPointerStrength(value);
    }

    setTrail(value: number): void {
        this.trail = clamp(value, 0.04, 1);
        this.renderer.setTrail(this.trail);
    }

    setAutoQuality(enabled: boolean): void {
        this.autoQuality = enabled;
        this.degradeSteps = 0;
    }

    /**
     * Switch between ordered scatter shapes. Accepts either a numeric
     * index (0..PATTERN_COUNT-1) or a pattern name (`"Free"`,
     * `"Concentric"`, …).
     */
    setPattern(value: number | string): string {
        let idx: number;
        if (typeof value === "string") {
            const found = PATTERN_NAMES.indexOf(value);
            idx = found >= 0 ? found : 0;
        } else {
            idx = Math.max(0, Math.min(PATTERN_COUNT - 1, Math.round(value)));
        }
        this.pattern = idx;
        this.updateIdleTargets();
        return PATTERN_NAMES[idx];
    }

    /**
     * Pick the swarm behaviour on top of the pattern: attract / repel /
     * whirl / drift / vortex. The pointer is consulted only for attract
     * and repel; the others apply their own field.
     */
    setMotion(value: number): number {
        const snapped = Math.max(1, Math.min(MOTION_COUNT, Math.round(value)));
        this.motion = (snapped - 1) / (MOTION_COUNT - 1);
        return snapped;
    }

    /**
     * Form the image. Every press uses a new random seed so the
     * particle↔sample pairing — and therefore the formation path — looks
     * different each time.
     */
    form(): void {
        this.latched = true;
        if (this.samples) {
            this.formSeed =
                (this.formSeed * 0x9e3779b1 + (Math.random() * 0xffffffff) | 0) >>> 0;
            this.applySamples(this.formSeed);
        }
        this.emitState();
    }

    /**
     * Scatter immediately, regardless of the current state. Every call uses
     * a fresh random seed, swirl angle, and speed scale so two consecutive
     * scatters never look the same.
     */
    /**
     * Roll a fresh random signature for the next burst: seed, global
     * rotation, speed envelope, and a wind push. Called by `scatter()` and
     * on release, so no two bursts share a motion profile.
     */
    private reseedScatter(): void {
        this.scatterSeed =
            (Math.random() * 0xffffffff + this.scatterSeed * 0x9e3779b1) >>> 0;
        this.scatterAngle = Math.random() * Math.PI * 2;
        this.scatterSpeed = 0.55 + Math.random() * 0.9;
        const wind = 0.08 + Math.random() * 0.25;
        const windAngle = Math.random() * Math.PI * 2;
        this.scatterWindX = Math.cos(windAngle) * wind;
        this.scatterWindY = Math.sin(windAngle) * wind;
    }

    scatter(): void {
        this.latched = false;
        this.held = false;
        this.reseedScatter();
        // Re-roll the idle homes too: previously the swarm always drifted
        // back to the same layout, which made every scatter look alike.
        this.updateIdleTargets();
        this.applyImpulse();
        this.emitState();
    }

    setHeld(held: boolean): void {
        if (this.held === held) return;
        this.held = held;
        if (!held && !this.latched && this.formWeight > 0.12) {
            // Releasing mid-formation is itself a burst, so give it its own
            // random signature instead of replaying the previous one.
            this.reseedScatter();
            this.updateIdleTargets();
            this.applyImpulse();
        }
        this.emitState();
    }

    setInsets(top: number, right: number, bottom: number, left: number): void {
        this.insets.top = top;
        this.insets.right = right;
        this.insets.bottom = bottom;
        this.insets.left = left;
        this.layoutTargets();
    }

    resize(width: number, height: number): void {
        const w = Math.max(1, width);
        const h = Math.max(1, height);
        if (w === this.width && h === this.height) return;
        this.width = w;
        this.height = h;
        this.renderer.resize(w, h, this.dpr());
        this.layoutTargets();
        this.updateIdleTargets();
        // Resizing clears the drawing buffer. Repaint in the same frame so the
        // user never sees a blank canvas between the resize and the next RAF.
        if (this.count > 0) this.paint();
    }
}

/* ------------------------------------------------------------------ *
 *  Install every mixin's prototype extensions on the freshly-declared *
 *  class. Each mixin extends via parameterised installXxx() to avoid  *
 *  module-evaluation order snags.                                    *
 * ------------------------------------------------------------------ */
installBuffers(ParticleSwarm);
installSampling(ParticleSwarm);
installPhysics(ParticleSwarm);
installRenderer(ParticleSwarm);
installLifecycle(ParticleSwarm);
installInteraction(ParticleSwarm);
// Patterns overrides `updateIdleTargets` and `applyImpulse`, so it must run
// after both the sampling and physics mixins.
installPatterns(ParticleSwarm);
installMotion(ParticleSwarm);
