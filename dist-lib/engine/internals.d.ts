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
export declare function resolveImage(input: ImageInput): Promise<ResolvedImage>;
/**
 * A canvas supports only one context type, so switching renderers means
 * swapping the element. Return whatever container we should place the swarm
 * canvas into so we can drop a fresh <canvas> on every renderer change.
 */
export declare function resolveContainer(host: HTMLElement): HTMLElement;
