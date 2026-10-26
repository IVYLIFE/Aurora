import type { ParticleSwarm } from "./index";
declare module "./index" {
    interface ParticleSwarm {
        bindStage(): void;
        unbindStage(): void;
        updatePointer(event: PointerEvent): void;
        onPointerDown(event: PointerEvent): void;
        onPointerMove(event: PointerEvent): void;
        onPointerUp(event: PointerEvent): void;
        onWindowPointerUp(): void;
        onPointerLeave(): void;
        onVisibilityChange(): void;
    }
}
export declare function installInteraction(T: typeof ParticleSwarm): void;
