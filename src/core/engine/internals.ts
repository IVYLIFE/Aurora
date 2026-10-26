import type { ImageInput } from "../types";

/**
 * A decoded image along with metadata and a way to free it. Prevents leaks
 * when the caller swaps images mid-flight.
 */
export interface ResolvedImage {
    source: CanvasImageSource;
    width: number;
    height: number;
    dispose(): void;
}

/** Turn whatever the caller passed (`string | HTMLImage | Blob | ...`) into
 *  a drawable canvas source. Throws nothing — invalid input yields a 0×0
 *  bitmap that renders as a single dot if we proceed. */
export async function resolveImage(input: ImageInput): Promise<ResolvedImage> {
    if (typeof input === "string") {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = input;
        await img.decode();
        return {
            source: img,
            width: img.naturalWidth,
            height: img.naturalHeight,
            dispose: () => {},
        };
    }
    if (input instanceof Blob) {
        const bitmap = await createImageBitmap(input, { imageOrientation: "from-image" });
        return {
            source: bitmap,
            width: bitmap.width,
            height: bitmap.height,
            dispose: () => bitmap.close(),
        };
    }
    if (input instanceof HTMLImageElement) {
        if (!input.complete) await input.decode();
        return {
            source: input,
            width: input.naturalWidth,
            height: input.naturalHeight,
            dispose: () => {},
        };
    }
    return {
        source: input,
        width: input.width,
        height: input.height,
        dispose: () => {},
    };
}

/**
 * A canvas supports only one context type, so switching renderers means
 * swapping the element. Return whatever container we should place the swarm
 * canvas into so we can drop a fresh <canvas> on every renderer change.
 */
export function resolveContainer(host: HTMLElement): HTMLElement {
    if (host instanceof HTMLCanvasElement) {
        if (getComputedStyle(host).position === "static") {
            host.style.position = "relative";
        }
        return host.parentElement ?? host;
    }
    if (getComputedStyle(host).position === "static") {
        host.style.position = "relative";
    }
    return host;
}
