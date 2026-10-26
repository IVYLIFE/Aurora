/**
 * Image → particle targets.
 *
 * The image is decoded once, drawn to an offscreen canvas at a configurable
 * maximum edge, then every visible pixel becomes a candidate target. Keeping
 * the readback small (a few hundred px per side) is what makes re-sampling on
 * a Detail change cheap enough to feel instant.
 */

export interface ImageSamples {
    width: number;
    height: number;
    /** Normalised image-space coordinates in 0..1. */
    u: Float32Array;
    v: Float32Array;
    /** Packed 0xRRGGBB. */
    color: Uint32Array;
    count: number;
}

export function sampleImage(
    source: CanvasImageSource,
    srcWidth: number,
    srcHeight: number,
    maxEdge = 640,
): ImageSamples {
    if (!srcWidth || !srcHeight) throw new Error("That image has no pixels.");

    const edge = Math.max(80, Math.min(1400, Math.round(maxEdge)));
    const scale = Math.min(1, edge / Math.max(srcWidth, srcHeight));
    const w = Math.max(1, Math.round(srcWidth * scale));
    const h = Math.max(1, Math.round(srcHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas 2D is not available in this browser.");

    ctx.drawImage(source, 0, 0, w, h);
    let data: Uint8ClampedArray;
    try {
        data = ctx.getImageData(0, 0, w, h).data;
    } catch {
        throw new Error("That image is not readable here (CORS). Try uploading a file instead.");
    }

    // Auto-remove a flat background (stickers, screenshots, cut-outs).
    // Four corners vote on whether the image sits on one solid colour. Sampling
    // that colour would waste particles on dots that read as empty canvas.
    const corners = [0, w - 1, (h - 1) * w, h * w - 1];
    let bgR = 0;
    let bgG = 0;
    let bgB = 0;
    let flatBg = true;
    for (const corner of corners) {
        const i = corner * 4;
        if (data[i + 3] < 200) {
            flatBg = false;
            break;
        }
        bgR += data[i];
        bgG += data[i + 1];
        bgB += data[i + 2];
    }
    if (flatBg) {
        bgR /= 4;
        bgG /= 4;
        bgB /= 4;
        for (const corner of corners) {
            const i = corner * 4;
            if (
                Math.abs(data[i] - bgR) > 22 ||
                Math.abs(data[i + 1] - bgG) > 22 ||
                Math.abs(data[i + 2] - bgB) > 22
            ) {
                flatBg = false;
                break;
            }
        }
    }

    // Only trim near-invisible pixels. Dark subject detail (fur, shadows, hair)
    // matters for fidelity, so it is kept.
    const bgReach = flatBg ? 26 : 0;
    const bgLimit = bgReach * bgReach;

    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 32) continue;
        if (data[i] + data[i + 1] + data[i + 2] < 8) continue;
        if (flatBg) {
            const dr = data[i] - bgR;
            const dg = data[i + 1] - bgG;
            const db = data[i + 2] - bgB;
            if (dr * dr + dg * dg + db * db < bgLimit) continue;
        }
        count++;
    }

    if (count === 0) throw new Error("No visible pixels found in that image.");

    const u = new Float32Array(count);
    const v = new Float32Array(count);
    const color = new Uint32Array(count);

    let out = 0;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            if (data[i + 3] < 32) continue;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            if (r + g + b < 8) continue;
            if (flatBg) {
                const dr = r - bgR;
                const dg = g - bgG;
                const db = b - bgB;
                if (dr * dr + dg * dg + db * db < bgLimit) continue;
            }
            u[out] = (x + 0.5) / w;
            v[out] = (y + 0.5) / h;
            color[out] = (r << 16) | (g << 8) | b;
            out++;
        }
    }

    return { width: w, height: h, u, v, color, count: out };
}
