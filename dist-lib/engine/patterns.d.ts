import { ParticleSwarm } from "./index";
declare module "./index" {
    interface ParticleSwarm {
        currentPatternMode(): number;
        currentPatternName(): string;
        updateIdleTargets(): void;
        applyImpulse(): void;
    }
}
export declare const PATTERN_COUNT = 6;
export declare const PATTERN_NAMES: readonly string[];
export declare function installPatterns(T: typeof ParticleSwarm): void;
