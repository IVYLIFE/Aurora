import type { ParticleSwarm } from "./index";

/* ------------------------------------------------------------------ *
 *  Pointer / keyboard / visibility events. Real addEventListener is   *
 *  fed by `stageEvents` / `windowEvents` (defined in index.ts as      *
 *  arrow closures), so we can cleanly add *and* remove the listeners. *
 * ------------------------------------------------------------------ */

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

export function installInteraction(T: typeof ParticleSwarm): void {
    T.prototype.bindStage = function (this: ParticleSwarm): void {
        if (this.bound) return;
        this.bound = true;
        this.stage.addEventListener("pointerdown", this.stageEvents.down);
        this.stage.addEventListener("pointermove", this.stageEvents.move);
        this.stage.addEventListener("pointerup", this.stageEvents.up);
        this.stage.addEventListener("pointercancel", this.stageEvents.up);
        this.stage.addEventListener("pointerleave", this.stageEvents.leave);
        this.observer.observe(this.stage);
    };

    T.prototype.unbindStage = function (this: ParticleSwarm): void {
        if (!this.bound) return;
        this.bound = false;
        this.stage.removeEventListener("pointerdown", this.stageEvents.down);
        this.stage.removeEventListener("pointermove", this.stageEvents.move);
        this.stage.removeEventListener("pointerup", this.stageEvents.up);
        this.stage.removeEventListener("pointercancel", this.stageEvents.up);
        this.stage.removeEventListener("pointerleave", this.stageEvents.leave);
        this.observer.unobserve(this.stage);
    };

    T.prototype.updatePointer = function (this: ParticleSwarm, event: PointerEvent): void {
        const rect = this.stage.getBoundingClientRect();
        const nx = event.clientX - rect.left;
        const ny = event.clientY - rect.top;
        const now = performance.now();
        const dt = (now - this.pointerLastT) / 1000;
        if (dt > 0 && dt < 0.5) {
            const ix = (nx - this.pointerLastX) / dt;
            const iy = (ny - this.pointerLastY) / dt;
            // Clamp wildly slow / stale burst events so a tiny jitter doesn't
            // produce a huge velocity vector.
            const cx = Math.max(-2500, Math.min(2500, ix));
            const cy = Math.max(-2500, Math.min(2500, iy));
            this.pointerVx = this.pointerVx * 0.6 + cx * 0.4;
            this.pointerVy = this.pointerVy * 0.6 + cy * 0.4;
        }
        this.pointerX = nx;
        this.pointerY = ny;
        this.pointerLastX = nx;
        this.pointerLastY = ny;
        this.pointerLastT = now;
    };

    T.prototype.onPointerDown = function (this: ParticleSwarm, event: PointerEvent): void {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        if (event.cancelable) event.preventDefault();
        this.updatePointer(event);
        this.pointerActive = true;
        this.setHeld(true);
        try {
            this.stage.setPointerCapture(event.pointerId);
        } catch {
            // Safari can refuse capture; the window pointerup listener still
            // catches the release.
        }
    };

    T.prototype.onPointerMove = function (this: ParticleSwarm, event: PointerEvent): void {
        this.updatePointer(event);
        this.pointerActive = true;
    };

    T.prototype.onPointerUp = function (this: ParticleSwarm, event: PointerEvent): void {
        this.updatePointer(event);
        this.setHeld(false);
        if (event.pointerType !== "mouse") this.pointerActive = false;
    };

    T.prototype.onWindowPointerUp = function (this: ParticleSwarm): void {
        this.setHeld(false);
    };

    T.prototype.onPointerLeave = function (this: ParticleSwarm): void {
        this.pointerActive = false;
        // Don't zero the velocity tail — a user that left the stage may have
        // been flicking; the tail naturally decays in tick().
    };

    T.prototype.onVisibilityChange = function (this: ParticleSwarm): void {
        this.visible = document.visibilityState === "visible";
        this.syncRunning();
    };
}
