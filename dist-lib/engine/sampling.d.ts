import type { ParticleSwarm } from "./index";
declare module "./index" {
    interface ParticleSwarm {
        applySamples(seed?: number): void;
        layoutTargets(): void;
        updateIdleTargets(): void;
    }
}
export declare function installSampling(T: typeof ParticleSwarm): void;
