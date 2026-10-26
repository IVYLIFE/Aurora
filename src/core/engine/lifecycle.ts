import type { ParticleSwarm } from "./index";
import { MAX_STEPS, MIN_COUNT, STEP } from "./constants";

/* ------------------------------------------------------------------ *
 *  RAF loop, visibility, auto quality degradation, and shutdown.    *
 * ------------------------------------------------------------------ */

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

export function installLifecycle(T: typeof ParticleSwarm): void {
    T.prototype.tick = function (this: ParticleSwarm, now: number): void {
        if (!this.running) return;
        this.raf = requestAnimationFrame((t) => this.tick(t));

        if (this.lastTime === 0) this.lastTime = now;
        let delta = (now - this.lastTime) / 1000;
        this.lastTime = now;
        if (delta > 0.1) delta = 0.1;
        if (delta <= 0) return;

        if (delta < 0.2) {
            const instant = 1 / delta;
            this.fps += (instant - this.fps) * 0.08;
        }

        this.accumulator += delta;
        let steps = 0;
        while (this.accumulator >= STEP && steps < MAX_STEPS) {
            this.update(STEP);
            this.accumulator -= STEP;
            steps++;
        }
        if (steps === MAX_STEPS) this.accumulator = 0;

        this.renderer.draw(this.x, this.y, this.sizes);

        const floor = this.renderer.kind === "webgl" ? 24000 : MIN_COUNT;
        if (
            this.autoQuality &&
            this.samples &&
            !this.held &&
            !this.latched &&
            this.formWeight < 0.25 &&
            now - this.lastQualityCheck > 1000 &&
            this.fps < 90 &&
            this.degradeSteps < 4 &&
            this.count > floor
        ) {
            this.lastQualityCheck = now;
            this.degradeSteps++;
            // Drop roughly a third of the particles per step so we recover
            // to ≥ 90 fps quickly instead of slowly bleeding down one grade
            // at a time.
            this.setCount(
                Math.max(floor, Math.round((this.count * 0.66) / 500) * 500),
            );
            this.options.onQualityChange?.(this.count);
        }
    };

    T.prototype.start = function (this: ParticleSwarm): void {
        if (this.running || this.destroyed) return;
        this.running = true;
        this.lastTime = 0;
        this.accumulator = 0;
        this.raf = requestAnimationFrame((t) => this.tick(t));
    };

    T.prototype.pause = function (this: ParticleSwarm): void {
        this.running = false;
        if (this.raf) cancelAnimationFrame(this.raf);
        this.raf = 0;
    };

    T.prototype.syncRunning = function (this: ParticleSwarm): void {
        const shouldRun = this.visible && this.inView && !this.destroyed;
        if (shouldRun) this.start();
        else this.pause();
    };

    T.prototype.emitState = function (this: ParticleSwarm): void {
        const state = {
            held: this.held,
            latched: this.latched,
            form: this.formWeight,
        };
        this.options.onState?.(state);
    };

    T.prototype.destroy = function (this: ParticleSwarm): void {
        if (this.destroyed) return;
        this.destroyed = true;
        this.pause();
        this.observer.disconnect();
        this.unbindStage();
        window.removeEventListener("pointerup", this.windowEvents.pointerUp);
        document.removeEventListener(
            "visibilitychange",
            this.windowEvents.visibility,
        );
        this.renderer.destroy();
        this.stage.remove();
        this.image?.dispose();
        this.image = null;
    };
}
