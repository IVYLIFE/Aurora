import type { ParticleSwarm } from "./index";
declare module "./index" {
    interface ParticleSwarm {
        update(dt: number): void;
        applyImpulse(): void;
    }
}
export declare function installPhysics(T: typeof ParticleSwarm): void;
