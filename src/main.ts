import "./style.css";
import { ParticleSwarm } from "./core/engine";
import { supportsWebGL2 } from "./core/renderers/webgl";
import { createDefaultScene } from "./demo/default-scene";
import type { RendererKind, SwarmState } from "./core/types";

const $ = <T extends Element>(selector: string): T => {
    const el = document.querySelector<T>(selector);
    if (!el) throw new Error(`Missing element: ${selector}`);
    return el;
};

const stage = $<HTMLElement>("#stage");
const fpsEl = $<HTMLElement>("#fps");
const hintEl = $<HTMLElement>("#hint");
const uploadBtn = $<HTMLButtonElement>("#uploadBtn");
const formBtn = $<HTMLButtonElement>("#formBtn");
const scatterBtn = $<HTMLButtonElement>("#scatterBtn");
const tuneBtn = $<HTMLButtonElement>("#tuneBtn");
const panel = $<HTMLElement>("#panel");
const closePanelBtn = $<HTMLButtonElement>("#closePanel");
const fileInput = $<HTMLInputElement>("#file");
const dropEl = $<HTMLElement>("#drop");
const toastEl = $<HTMLElement>("#toast");
const resetBtn = $<HTMLButtonElement>("#resetBtn");

const countRange = $<HTMLInputElement>("#countRange");
const countVal = $<HTMLElement>("#countVal");
const detailRange = $<HTMLInputElement>("#detailRange");
const detailVal = $<HTMLElement>("#detailVal");
const sizeRange = $<HTMLInputElement>("#sizeRange");
const sizeVal = $<HTMLElement>("#sizeVal");
const springRange = $<HTMLInputElement>("#springRange");
const springVal = $<HTMLElement>("#springVal");
const driftRange = $<HTMLInputElement>("#driftRange");
const driftVal = $<HTMLElement>("#driftVal");
const patternVal = $<HTMLElement>("#patternVal");
const motionVal = $<HTMLElement>("#motionVal");
const patternPills = [
    ...document.querySelectorAll<HTMLButtonElement>(".pill[data-pattern]"),
];
const motionPills = [
    ...document.querySelectorAll<HTMLButtonElement>(".pill[data-motion]"),
];

const MOTION_LABELS = ["Attract", "Repel", "Whirl"];
const forceRange = $<HTMLInputElement>("#forceRange");
const forceVal = $<HTMLElement>("#forceVal");
const trailRange = $<HTMLInputElement>("#trailRange");
const trailVal = $<HTMLElement>("#trailVal");
const autoQuality = $<HTMLInputElement>("#autoQuality");

const rendererButtons = [...document.querySelectorAll<HTMLButtonElement>(".seg-btn")];
const scaleButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-scale]")];

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const defaultDrift = reduceMotion ? 0 : 140;
const defaultDetail = 640;
const defaultForce = 2200;
const defaultTrail = 0.6;

let toastTimer = 0;
let introFormTimer = 0;
let introScatterTimer = 0;
let autoReleaseTimer = 0;
let detailTimer = 0;
let userInteracted = false;

function toast(message: string, duration = 2600): void {
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove("is-visible"), duration);
}

function formatCount(value: number): string {
    return value.toLocaleString("en-US");
}

function syncCountUI(): void {
    const count = swarm.particleCount;
    countVal.textContent = formatCount(count);
    countRange.value = String(Math.min(300000, Math.max(2000, count)));
}

function setRendererUI(kind: RendererKind): void {
    for (const button of rendererButtons) {
        button.classList.toggle("is-active", button.dataset.renderer === kind);
    }
}

function updateState(state: SwarmState): void {
    formBtn.classList.toggle("is-active", state.latched);
    document.body.classList.toggle("is-holding", state.held);

    if (state.held) {
        hintEl.textContent = state.latched ? "Release to keep" : "Release to scatter";
    } else if (state.latched) {
        hintEl.textContent = "Formed — press Scatter to release";
    } else {
        hintEl.innerHTML =
            '<span class="hint-key">Press &amp; hold</span> anywhere to form the image';
    }
}

const initialRenderer: RendererKind = supportsWebGL2() ? "webgl" : "canvas2d";

const swarm = new ParticleSwarm(stage, {
    count: "auto",
    renderer: initialRenderer,
    detail: defaultDetail,
    renderScale: "auto",
    trail: defaultTrail,
    drift: defaultDrift,
    spring: 48,
    pointer: { strength: defaultForce, radius: 160, mode: "attract" },
    background: "#06080d",
    maxDpr: 2,
    autoQuality: true,
    onState: updateState,
    onReady: syncCountUI,
    onRendererChange: setRendererUI,
    onQualityChange: (count) => {
        syncCountUI();
        toast(`Auto quality → ${formatCount(count)} particles`);
    },
});

function syncPatternPills(): void {
    const current = swarm.currentPatternName();
    if (patternVal) patternVal.textContent = current;
    patternPills.forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.pattern === current);
    });
}

function syncMotionPills(): void {
    const idx = swarm.currentMotionMode();
    if (motionVal) motionVal.textContent = MOTION_LABELS[idx] ?? "—";
    motionPills.forEach((btn) => {
        btn.classList.toggle("is-active", Number(btn.dataset.motion) === idx + 1);
    });
}

setRendererUI(initialRenderer);
syncPatternPills();
syncMotionPills();

if (import.meta.env.DEV) {
    (window as unknown as { __swarm: ParticleSwarm }).__swarm = swarm;
}

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

function applyInsets(): void {
    const mobile = window.innerWidth < 760;
    swarm.setInsets(mobile ? 64 : 84, mobile ? 10 : 34, mobile ? 136 : 132, mobile ? 10 : 34);
}

const resizeObserver = new ResizeObserver(() => {
    applyInsets();
    swarm.resize(stage.clientWidth, stage.clientHeight);
});
resizeObserver.observe(stage);
applyInsets();
swarm.resize(stage.clientWidth, stage.clientHeight);

/* ------------------------------------------------------------------ */
/* Load default scene                                                  */
/* ------------------------------------------------------------------ */

function clearIntroTimers(): void {
    window.clearTimeout(introFormTimer);
    window.clearTimeout(introScatterTimer);
    introFormTimer = 0;
    introScatterTimer = 0;
}

async function loadDefaultScene(): Promise<void> {
    try {
        await swarm.setImage(createDefaultScene());
        syncCountUI();
        if (reduceMotion) {
            swarm.form();
            return;
        }
        introFormTimer = window.setTimeout(() => {
            if (!userInteracted) swarm.form();
        }, 700);
        introScatterTimer = window.setTimeout(() => {
            if (!userInteracted && !swarm.isHeld) swarm.scatter();
        }, 4600);
    } catch (error) {
        console.error(error);
        toast("Could not build the default scene");
    }
}

/* ------------------------------------------------------------------ */
/* Image input                                                         */
/* ------------------------------------------------------------------ */

function clearAutoRelease(): void {
    window.clearTimeout(autoReleaseTimer);
    autoReleaseTimer = 0;
}

async function useFile(file: File): Promise<void> {
    if (!file.type.startsWith("image/")) {
        toast("That file is not an image");
        return;
    }

    userInteracted = true;
    clearIntroTimers();
    clearAutoRelease();
    uploadBtn.classList.add("is-busy");

    try {
        await swarm.setImage(file);
        // The new image takes the place of the old one but stays where the swarm
        // is — pressing & hold or the Form button re-converges into the picture.
        syncCountUI();
        toast("Image loaded — press & hold anywhere to reform");
    } catch (error) {
        const message = error instanceof Error ? error.message : "Could not read that image";
        toast(message, 3400);
    } finally {
        uploadBtn.classList.remove("is-busy");
    }
}

uploadBtn.addEventListener("click", () => {
    userInteracted = true;
    clearIntroTimers();
    fileInput.click();
});

fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (file) void useFile(file);
});

/* ------------------------------------------------------------------ */
/* Drag & drop                                                        */
/* ------------------------------------------------------------------ */

let dragDepth = 0;

window.addEventListener("dragenter", (event) => {
    if (!event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
    dragDepth++;
    dropEl.classList.add("is-visible");
});

window.addEventListener("dragover", (event) => {
    if (!event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
});

window.addEventListener("dragleave", () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropEl.classList.remove("is-visible");
});

window.addEventListener("drop", (event) => {
    event.preventDefault();
    dragDepth = 0;
    dropEl.classList.remove("is-visible");
    const file = event.dataTransfer?.files?.[0];
    if (file) void useFile(file);
});

/* ------------------------------------------------------------------ */
/* Interaction                                                         */
/* ------------------------------------------------------------------ */

stage.addEventListener(
    "pointerdown",
    () => {
        userInteracted = true;
        clearIntroTimers();
        clearAutoRelease();
    },
    { capture: true },
);

formBtn.addEventListener("click", () => {
    userInteracted = true;
    clearIntroTimers();
    clearAutoRelease();
    swarm.form();
});

scatterBtn.addEventListener("click", () => {
    userInteracted = true;
    clearIntroTimers();
    clearAutoRelease();
    swarm.scatter();
});

window.addEventListener("keydown", (event) => {
    if (event.code !== "Space" || event.repeat) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("input, button, textarea, select, [contenteditable]")) return;
    event.preventDefault();
    userInteracted = true;
    clearIntroTimers();
    clearAutoRelease();
    swarm.setHeld(true);
});

window.addEventListener("keyup", (event) => {
    if (event.code !== "Space") return;
    swarm.setHeld(false);
});

window.addEventListener("blur", () => {
    swarm.setHeld(false);
});

/* ------------------------------------------------------------------ */
/* Panel                                                               */
/* ------------------------------------------------------------------ */

function setPanelOpen(open: boolean): void {
    panel.classList.toggle("is-open", open);
    panel.setAttribute("aria-hidden", String(!open));
    tuneBtn.classList.toggle("is-active", open);
    tuneBtn.setAttribute("aria-expanded", String(open));
    // Don't leave an explanation open behind a closed panel — reopening the
    // panel should start from a clean slate.
    if (!open) closeAllInfo(false);
}

tuneBtn.addEventListener("click", () => {
    setPanelOpen(!panel.classList.contains("is-open"));
});

closePanelBtn.addEventListener("click", () => setPanelOpen(false));

document.addEventListener("pointerdown", (event) => {
    if (!panel.classList.contains("is-open")) return;
    const target = event.target as Node;
    if (!panel.contains(target) && !tuneBtn.contains(target)) setPanelOpen(false);
});

window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setPanelOpen(false);
});

/* ------------------------------------------------------------------ */
/* Info popovers                                                       */
/* ------------------------------------------------------------------ */

const infoBlocks = [...document.querySelectorAll<HTMLDetailsElement>(".info")];

/** Expand or collapse one explanation with a height animation. `<details>`
 *  flips instantly by itself, which is why the panel used to jump. */
function animateInfo(details: HTMLDetailsElement, open: boolean): void {
    const body = details.querySelector<HTMLElement>(".info-body");
    if (!body) {
        details.open = open;
        return;
    }

    // Drop any in-flight animation and its inline sizing before measuring.
    for (const animation of body.getAnimations()) animation.cancel();
    body.style.overflow = "";
    body.style.height = "";
    body.style.marginTop = "";

    if (open) details.open = true;

    const from = open
        ? { height: "0px", marginTop: "0px", opacity: 0 }
        : {
              height: `${body.getBoundingClientRect().height}px`,
              marginTop: "8px",
              opacity: 1,
          };
    const to = open
        ? { height: `${body.scrollHeight}px`, marginTop: "8px", opacity: 1 }
        : { height: "0px", marginTop: "0px", opacity: 0 };

    body.style.overflow = "hidden";
    const animation = body.animate([from, to], {
        duration: open ? 200 : 150,
        easing: open
            ? "cubic-bezier(0.22, 0.8, 0.24, 1)"
            : "cubic-bezier(0.4, 0, 0.7, 0.3)",
    });

    animation.addEventListener("finish", () => {
        if (!open) details.open = false;
        body.style.overflow = "";
        body.style.height = "";
        body.style.marginTop = "";
    });
}

function closeAllInfo(animate = true): void {
    for (const details of infoBlocks) {
        if (!details.open) continue;
        if (animate) animateInfo(details, false);
        else details.open = false;
    }
}

for (const details of infoBlocks) {
    const summary = details.querySelector("summary");
    if (!summary) continue;
    summary.addEventListener("click", (event) => {
        // Take over the native toggle so open/close can be animated.
        event.preventDefault();
        if (details.open) {
            animateInfo(details, false);
            return;
        }
        // Accordion: at most one explanation open at a time.
        closeAllInfo();
        animateInfo(details, true);
    });
}

// Clicking anywhere outside the open explanation (including elsewhere in the
// sidebar) closes it, instead of requiring another click on the same "i".
document.addEventListener("pointerdown", (event) => {
    const target = event.target as Node;
    if (infoBlocks.some((details) => details.contains(target))) return;
    closeAllInfo();
});

/* ------------------------------------------------------------------ */
/* Sliders                                                             */
/* ------------------------------------------------------------------ */

countRange.addEventListener("input", () => {
    countVal.textContent = formatCount(Number(countRange.value));
});

countRange.addEventListener("change", () => {
    autoQuality.checked = false;
    swarm.setAutoQuality(false);
    swarm.setCount(Number(countRange.value));
    syncCountUI();
});

detailRange.addEventListener("input", () => {
    const value = Number(detailRange.value);
    detailVal.textContent = value + " px";
    window.clearTimeout(detailTimer);
    detailTimer = window.setTimeout(() => {
        try {
            swarm.setDetail(value);
        } catch (error) {
            console.error(error);
            toast("Could not re-sample that image");
        }
    }, 120);
});

sizeRange.addEventListener("input", () => {
    const value = Number(sizeRange.value);
    sizeVal.textContent = value.toFixed(1) + "×";
    swarm.setParticleSize(value);
});

springRange.addEventListener("input", () => {
    const value = Number(springRange.value);
    springVal.textContent = String(value);
    swarm.setSpring(value);
});

driftRange.addEventListener("input", () => {
    const value = Number(driftRange.value);
    driftVal.textContent = String(value);
    swarm.setDrift(value);
});

patternPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        const name = btn.dataset.pattern;
        if (!name) return;
        const value = swarm.setPattern(name);
        if (patternVal) patternVal.textContent = value;
        patternPills.forEach((b) =>
            b.classList.toggle("is-active", b.dataset.pattern === value),
        );
    });
});

motionPills.forEach((btn) => {
    btn.addEventListener("click", () => {
        const raw = Number(btn.dataset.motion);
        if (!Number.isFinite(raw)) return;
        swarm.setMotion(raw);
        syncMotionPills();
    });
});

forceRange.addEventListener("input", () => {
    const value = Number(forceRange.value);
    forceVal.textContent = formatCount(value);
    swarm.setPointerStrength(value);
});

trailRange.addEventListener("input", () => {
    const value = Number(trailRange.value);
    trailVal.textContent = Math.round(value * 100) + "%";
    swarm.setTrail(value);
});

autoQuality.addEventListener("change", () => {
    swarm.setAutoQuality(autoQuality.checked);
});

for (const button of scaleButtons) {
    button.addEventListener("click", () => {
        const raw = button.dataset.scale ?? "auto";
        const scale = raw === "auto" ? "auto" : Number(raw);
        swarm.setRenderScale(scale);
        for (const other of scaleButtons) other.classList.toggle("is-active", other === button);
        $<HTMLElement>("#scaleVal").textContent = raw === "auto" ? "Auto" : raw + "×";
    });
}

resetBtn.addEventListener("click", () => {
    detailRange.value = String(defaultDetail);
    detailVal.textContent = defaultDetail + " px";
    swarm.setDetail(defaultDetail);

    for (const button of scaleButtons) {
        button.classList.toggle("is-active", button.dataset.scale === "auto");
    }
    $<HTMLElement>("#scaleVal").textContent = "Auto";
    swarm.setRenderScale("auto");

    sizeRange.value = "1";
    sizeVal.textContent = "1.0×";
    swarm.setParticleSize(1);

    springRange.value = "48";
    springVal.textContent = "48";
    swarm.setSpring(48);

    driftRange.value = String(defaultDrift);
    driftVal.textContent = String(defaultDrift);
    swarm.setDrift(defaultDrift);

    swarm.setPattern("Free");
    syncPatternPills();

    swarm.setMotion(1);
    syncMotionPills();

    forceRange.value = String(defaultForce);
    forceVal.textContent = formatCount(defaultForce);
    swarm.setPointerStrength(defaultForce);

    trailRange.value = String(defaultTrail);
    trailVal.textContent = Math.round(defaultTrail * 100) + "%";
    swarm.setTrail(defaultTrail);

    autoQuality.checked = true;
    swarm.setAutoQuality(true);
    swarm.setAutoCount();
    syncCountUI();
    toast("Defaults restored");
});

/* ------------------------------------------------------------------ */
/* Renderer toggle                                                     */
/* ------------------------------------------------------------------ */

for (const button of rendererButtons) {
    button.addEventListener("click", () => {
        const kind: RendererKind = button.dataset.renderer === "webgl" ? "webgl" : "canvas2d";
        if (!swarm.setRenderer(kind)) {
            toast("WebGL2 is not available in this browser");
            return;
        }
        setRendererUI(kind);
        syncCountUI();
        toast(kind === "webgl" ? "WebGL renderer — dense point cloud" : "Canvas 2D renderer");
    });
}

/* ------------------------------------------------------------------ */
/* FPS readout                                                         */
/* ------------------------------------------------------------------ */

const fpsTimer = window.setInterval(() => {
    const fps = swarm.getFps();
    const value = fpsEl.querySelector("b");
    if (value) value.textContent = String(Math.round(fps));
    fpsEl.dataset.level = fps < 45 ? "low" : "ok";
}, 600);

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

void loadDefaultScene();

if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        window.clearInterval(fpsTimer);
        window.clearTimeout(toastTimer);
        window.clearTimeout(detailTimer);
        clearIntroTimers();
        clearAutoRelease();
        resizeObserver.disconnect();
        swarm.destroy();
    });
}
