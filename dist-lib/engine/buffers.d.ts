import type { ParticleSwarm } from "./index";
declare module "./index" {
    interface ParticleSwarm {
        resolveCount(): number;
        allocate(next: number, keepAuto?: boolean): void;
    }
}
export declare function installBuffers(T: typeof ParticleSwarm): void;
