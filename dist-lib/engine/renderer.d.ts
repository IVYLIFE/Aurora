import type { ParticleSwarm } from "./index";
import type { Renderer } from "../renderers/renderer";
import type { RendererKind } from "../types";
declare module "./index" {
    interface ParticleSwarm {
        dpr(): number;
        createCanvas(): HTMLCanvasElement;
        createRenderer(kind: RendererKind): Renderer;
    }
}
export declare function installRenderer(T: typeof ParticleSwarm): void;
