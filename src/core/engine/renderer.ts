import type { ParticleSwarm } from "./index";
import type { Renderer } from "../renderers/renderer";
import { Canvas2DRenderer } from "../renderers/canvas2d";
import { WebGLRenderer } from "../renderers/webgl";
import { clamp } from "../math";
import type { RendererKind } from "../types";

/* ------------------------------------------------------------------ *
 *  Canvas + renderer lifecycle. `dpr()` decides the internal pixel   *
 *  ratio (Canvas 2D forces 1× so retina doesn't quadruple its         *
 *  work); `createCanvas()` makes a fresh <canvas> on every renderer  *
 *  swap because a single canvas can only have one context.            *
 * ------------------------------------------------------------------ */

declare module "./index" {
    interface ParticleSwarm {
        dpr(): number;
        createCanvas(): HTMLCanvasElement;
        createRenderer(kind: RendererKind): Renderer;
        paint(): void;
    }
}

export function installRenderer(T: typeof ParticleSwarm): void {
    T.prototype.dpr = function (this: ParticleSwarm): number {
        if (this.renderScale === "auto") {
            // Both renderers render at native CSS pixels by default so
            // WebGL and Canvas 2D produce the same visible dot size.
            // Higher-resolution rendering is opt-in via the "Render scale"
            // control; the slider is the recommended way to scale up.
            return 1;
        }
        return clamp(this.renderScale, 0.5, 3);
    };

    T.prototype.createCanvas = function (this: ParticleSwarm): HTMLCanvasElement {
        const canvas = document.createElement("canvas");
        canvas.className = "swarm-canvas";
        canvas.setAttribute("aria-hidden", "true");
        canvas.style.cssText =
            "position:absolute;inset:0;display:block;width:100%;height:100%;" +
            "touch-action:none;user-select:none;-webkit-user-select:none;";
        this.container.appendChild(canvas);
        return canvas;
    };

    T.prototype.createRenderer = function (
        this: ParticleSwarm,
        kind: RendererKind,
    ): Renderer {
        if (kind === "webgl") return new WebGLRenderer(this.stage, this.background);
        return new Canvas2DRenderer(this.stage, this.background);
    };

    /**
     * Draw the current particle state immediately, without advancing the
     * simulation. Used after a resize or renderer swap, both of which clear
     * the drawing buffer and would otherwise show one blank frame.
     */
    T.prototype.paint = function (this: ParticleSwarm): void {
        this.renderer.draw(this.x, this.y, this.sizes);
    };
}
