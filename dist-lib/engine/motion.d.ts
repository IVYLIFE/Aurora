import type { ParticleSwarm } from "./index";
export declare const MOTION_COUNT = 3;
declare module "./index" {
    interface ParticleSwarm {
        currentMotionMode(): number;
    }
}
export declare function installMotion(T: typeof ParticleSwarm): void;
