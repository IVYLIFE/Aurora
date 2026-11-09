# Aurora

**An interactive particle image — a picture that assembles itself out of
hundreds of thousands of glowing points, and shatters back into drifting dust
when you let go.**

You hand Aurora an image. It samples it pixel by pixel and turns it into a
suspended swarm. Press and hold and the swarm converges into the picture — dense,
still, and faithful to the source; release and it bursts apart with a fresh
random scatter, then drifts and gathers toward your cursor until you pull it back
together. Both halves are repeatable: every form reshuffles which particle settles
onto which pixel, so the image reassembles differently each time, and every
scatter re-seeds the burst.

It is built with **TypeScript + WebGL2**, with a **Canvas 2D** fallback, and has
**zero runtime dependencies**. The engine is a self-contained `ParticleSwarm`
class that mounts into any container, owns its canvas and simulation loop, and
exposes the whole thing as a typed API. The demo page is a full-screen playground
built on top of it: upload or drag & drop an image, switch renderer live, and open
the Tune panel to adjust every physical and visual parameter without touching code.

- **300k particles @ 60fps** in WebGL on a 1440×900 canvas (headless test)
- **~43k particles @ 60fps** on the Canvas 2D fallback
- Zero runtime dependencies
- Adaptive quality, DPR cap, off-screen pause, reduced-motion support
- Renderer toggle, sampling detail, render scale and cursor mode in the HUD

The render is designed to read as the source image, not an abstract cloud: dense
exact-colour points, per-pixel targets, sub-pixel jitter, and a sampling edge you
can raise to 1100px.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production demo build
npm run build:lib  # dist-lib/ (engine JS + .d.ts)
```

## Use it

Mount into a container element — the engine creates and swaps its own canvas so
the renderer can change at runtime.

```ts
import { ParticleSwarm, supportsWebGL2 } from "./src/core";

const swarm = new ParticleSwarm(document.querySelector("#stage")!, {
  count: "auto",                 // or a number up to 300_000
  renderer: supportsWebGL2() ? "webgl" : "canvas2d",
  detail: 640,                   // image sampling edge, 160–1400
  renderScale: "auto",           // or 1 / 1.5 / 2 (explicit DPR)
  trail: 0.4,
  pointer: { mode: "attract", strength: 2200, radius: 160 },
  autoQuality: true,
  onState: ({ held, latched }) => console.log(held, latched),
});

await swarm.setImage(fileOrUrlOrCanvasOrBitmap);
swarm.form();               // latch into the image
swarm.scatter();            // release + swirl
swarm.setRenderer("webgl")  // live swap; returns false if WebGL2 is missing
swarm.destroy();            // clean up listeners, observers, RAF, GPU objects
```

**React (mount once)**

```tsx
useEffect(() => {
  const swarm = new ParticleSwarm(ref.current!, { renderer: "webgl" });
  void swarm.setImage("/photo.jpg");
  return () => swarm.destroy();
}, []);
```

## Interactions

| Action | Result |
| --- | --- |
| Press & hold the canvas | Swarm forms the image (shake-free; pointer force is disabled) |
| Release | Swarm scatters with a refresh of the random burst |
| Click Scatter | Always re-bursts with a fresh seed, swirl angle, and speed — even if it was already scattered |
| Click Form | Re-converges into the image and reshuffles the particle↔target pairing |
| Move the cursor | **Attract** particles locally while the swarm is loose (neutral during formation) |
| `Space` (hold) | Keyboard alternative to pointer hold |
| Drag & drop / `Upload` | Swap in a new image; the swarm stays where it is until you form it |
| `Tune` | All the controls — hover or focus a row to reveal what it does |

The first load auto-forms and scatters once as a preview. Uploads do **not**
auto-form — you choose when to pull the swarm into the new picture.

## Tests

The `tests/` directory holds Puppeteer scripts that exercise the live demo
against a local Chrome. The most useful ones:

| Script | Verifies |
| --- | --- |
| `tests/test-scatter-timing.cjs` | Scatter covers the entire canvas in ≤ 1s and reaches cv < 0.2 |
| `tests/test-stability.cjs` | A formed, latched image stays perfectly static (no shake) even with the cursor parked on it |
| `tests/test-randomness.cjs` | Two consecutive `scatter()` calls produce distinct seeds and trajectories |
| `tests/test-form-randomness.cjs` | Every `form()` press reshuffles the particle↔target pairing |
| `tests/test-help.cjs` | Per-property help text is hidden by default and revealed on hover/focus |
| `tests/test-perf.cjs` | FPS budget at WebGL 300k / 150k and Canvas 40k / 100k / 200k |
| `tests/test-degrade.cjs` | Auto quality drops the count in steps until FPS ≥ 90 |
| `tests/test-shots.cjs` | Saves PNG screenshots after targeted engine states |
| `tests/test-ui.cjs` | Count slider, renderer toggle, panel scrolling, mobile breakpoint |

```bash
npm test    # install puppeteer-core, run the suite, then prune
```

The scripts assume Chrome at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`.
Adjust the `CHROME` constant at the top of each script if yours lives elsewhere.

## Auto quality and the 90 fps floor

Auto quality samples the running frame-rate and degrades aggressively when it
drops below 90 fps. It now fires every ~1s and cuts the particle count by a
third per step, so a 300k Canvas scene applies itself back into the
≥ 90 fps range within a couple of seconds instead of slowly grinding down.
Canvas 2D is locked to 1× internal pixels in `auto` DPR mode so the fallback
can stretch to ~75k particles on retina without choking.

## API

```ts
new ParticleSwarm(container: HTMLElement, options?: SwarmOptions)

setImage(input: ImageInput): Promise<void>   // string | Blob | ImageBitmap | canvas
setRenderer(kind: "canvas2d" | "webgl"): boolean
setCount(n: number): number
setAutoCount(): number
setDetail(edge: number): number               // re-samples the current image
setRenderScale(scale: number | "auto"): void
setParticleSize(scale: number): void
setSpring(v: number): void
setDamping(v: number): void
setDrift(v: number): void
setPointerMode("attract" | "repel"): void
setPointerStrength(v: number): void
setRepel(v: number): void                     // alias for strength
setTrail(v: number): void
setAutoQuality(enabled: boolean): void
setInsets(top, right, bottom, left): void      // keep the image clear of UI
resize(width, height): void
form(): void
scatter(): void
setHeld(held: boolean): void
destroy(): void

canvas, rendererKind, particleCount, detailEdge, isHeld, isLatched, isReady,
getFps(), getRenderScale()
```

`SwarmOptions` also accepts `background`, `maxDpr`, `size`, `trail`,
`onReady`, `onState`, `onQualityChange`, and `onRendererChange`.

## Why it looks close to the photo

1. **Detail** — the image is resampled at up to 1100px on the long edge and
   read back with `getImageData`.
2. **Density** — auto budget is `area / 3.5`, capped at 300k for WebGL. At
   1440×900 that is 300k points over the drawn image: roughly one particle per
   source pixel, so the image survives.
3. **Exact colour** — WebGL uses the sampled RGB of every particle. No palette
   quantisation, no additive wash-out.
4. **Solid point sprites** — round sprites with a solid core and a short
   antialiased rim. Overlapping dots fill the frame instead of leaving grid
   holes.
5. **Sampling** — Morton-stratified selection with a jittered stride. Coverage
   stays even (no clumps) without the vertical banding an exact stride causes.
6. **Pairing** — particles and targets are Morton-sorted, so morphs travel
   coherently instead of criss-crossing.
7. **Physics** — spring + damping + drift + cursor force, fixed 1/60s step,
   typed arrays, no allocations in the loop.
8. **Trails** — WebGL accumulates into an offscreen framebuffer and blits each
   frame, so fading is stable even when the browser discards the default
   drawing buffer.

## Renderer notes

- **WebGL2**: one `drawArrays(POINTS)` per frame, per-particle colours,
  100k–300k particles. Auto-adapts down if FPS drops.
- **Canvas 2D**: palette-batched path fills (~28 draw calls per frame), auto
  budget `area / 30` capped at 55k. Right fallback for old GPUs and for very
  low budgets.
- A canvas can only hold one context type, so `setRenderer` replaces the canvas
  element inside your container. Do not hold a reference to `swarm.canvas`
  across a switch — read the getter again.

## File map

```
src/
  core/
    engine.ts              simulation, modes, input, renderer switch, loop
    sampler.ts             image → normalised colour samples (configurable edge)
    math.ts                palette, Morton keys, counting sort, RNG
    renderers/
      renderer.ts          renderer contract
      webgl.ts             WebGL2 points + offscreen trail buffer
      canvas2d.ts          batched Canvas 2D fallback
    types.ts
    index.ts               library entry
  demo/
    default-scene.ts       built-in procedural scene
  main.ts                  playground UI
```

## Next

- Shape providers (circle / ring / heart / text) on the same target pipeline.
- Multi-image morphs and per-particle colour transitions.
- Worker + `OffscreenCanvas` sampling for very large images.
- Extract `packages/core` + `packages/react` when the feel is locked.
