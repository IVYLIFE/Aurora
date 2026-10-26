import type { ParticleSwarm } from "./index";
declare module "./index" {
    interface ParticleSwarm {
        start(): void;
        pause(): void;
        syncRunning(): void;
        emitState(): void;
        destroy(): void;
        tick(now: number): void;
    }
}
export declare function installLifecycle(T: typeof ParticleSwarm): void;
