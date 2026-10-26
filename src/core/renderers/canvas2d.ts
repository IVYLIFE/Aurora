import type { Renderer } from "./renderer";
import type { RendererKind } from "../types";

interface Rgb {
    r: number;
    g: number;
    b: number;
}

function parseHex(hex: string): Rgb {
    const v = hex.replace("#", "");
    const n = parseInt(v.length === 3 ? v.replace(/(.)/g, "$1$1") : v, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/**
 * Batched Canvas 2D fallback.
 *
 * Particles are grouped into palette buckets once per image, so a frame is
 * a small number of path fills per colour rather than tens of thousands of
 * calls. Dots are batched circles (`moveTo`+`arc`) — feather-light on
 * retina.
 */
export class Canvas2DRenderer implements Renderer {
    readonly kind: RendererKind = "canvas2d";

    private readonly canvas: HTMLCanvasElement;
    private readonly ctx: CanvasRenderingContext2D;
    private readonly bg: Rgb;

    private width = 0;
    private height = 0;
    private trail = 0.3;
    private palette: string[] = [];
    private buckets: Uint32Array[] = [];

    constructor(canvas: HTMLCanvasElement, background: string) {
        this.canvas = canvas;
        this.bg = parseHex(background);
        const ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
        if (!ctx) throw new Error("Canvas 2D is not available in this browser.");
        this.ctx = ctx;
    }

    resize(width: number, height: number, dpr: number): void {
        if (width <= 0 || height <= 0) return;
        this.width = width;
        this.height = height;
        const ratio = Math.max(0.5, Math.min(dpr, 3));
        this.canvas.width = Math.max(1, Math.round(width * ratio));
        this.canvas.height = Math.max(1, Math.round(height * ratio));
        this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        this.fillFull();
    }

    setParticles(
        _colors: Uint32Array,
        palette: string[],
        buckets: Uint8Array,
        count: number,
    ): void {
        this.palette = palette;
        const lists: number[][] = palette.map(() => []);
        for (let i = 0; i < count; i++) {
            const bucket = buckets[i];
            if (bucket < lists.length) lists[bucket].push(i);
        }
        this.buckets = lists.map((list) => Uint32Array.from(list));
    }

    setTrail(trail: number): void {
        this.trail = Math.min(1, Math.max(0.06, trail));
    }

    draw(x: Float32Array, y: Float32Array, sizes: Float32Array): void {
        const ctx = this.ctx;
        ctx.globalCompositeOperation = "source-over";
        if (this.trail >= 1) {
            ctx.fillStyle = `rgb(${this.bg.r},${this.bg.g},${this.bg.b})`;
        } else {
            ctx.fillStyle = `rgba(${this.bg.r},${this.bg.g},${this.bg.b},${this.trail})`;
        }
        ctx.fillRect(0, 0, this.width, this.height);

        for (let b = 0; b < this.buckets.length; b++) {
            const list = this.buckets[b];
            if (list.length === 0) continue;
            ctx.beginPath();
            for (let j = 0; j < list.length; j++) {
                const i = list[j];
                const r = Math.max(0.32, sizes[i] * 0.5);
                ctx.moveTo(x[i] + r, y[i]);
                ctx.arc(x[i], y[i], r, 0, Math.PI * 2);
            }
            ctx.globalAlpha = 1;
            ctx.fillStyle = this.palette[b];
            ctx.fill();
        }
    }

    destroy(): void {
        this.buckets = [];
        this.palette = [];
    }

    private fillFull(): void {
        this.ctx.fillStyle = `rgb(${this.bg.r},${this.bg.g},${this.bg.b})`;
        this.ctx.fillRect(0, 0, this.width, this.height);
    }
}
