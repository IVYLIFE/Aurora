import type { Renderer } from "./renderer";
import type { RendererKind } from "../types";

/* ------------------------------------------------------------------ *
 *  WebGL2 renderer that mirrors the Canvas2D renderer exactly so the *
 *  user sees the same colour, shape, and scattering regardless of    *
 *  which backend is active. There is no framebuffer trail trick and  *
 *  no additive point blending — every frame is a fresh fade-then-   *
 *  draw, the same shape the fallback produces.                        *
 * ------------------------------------------------------------------ */

const POINT_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
layout(location = 1) in float aSize;
layout(location = 2) in vec3 aColor;
uniform vec2 uRes;
uniform float uDpr;
out vec3 vColor;
void main() {
  vec2 clip = (aPos / uRes) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = max(1.0, aSize * uDpr);
  vColor = aColor;
}`;

const POINT_FRAG = `#version 300 es
precision highp float;
in vec3 vColor;
out vec4 outColor;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d2 = dot(p, p);
  if (d2 > 1.0) discard;
  float alpha = 1.0 - smoothstep(0.65, 1.0, d2);
  outColor = vec4(vColor, alpha);
}`;

const QUAD_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aQuad;
void main() {
  gl_Position = vec4(aQuad, 0.0, 1.0);
}`;

const QUAD_FRAG = `#version 300 es
precision highp float;
uniform vec4 uColor;
out vec4 outColor;
void main() {
  outColor = uColor;
}`;

function compile(
    gl: WebGL2RenderingContext,
    type: number,
    src: string,
): WebGLShader {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("Could not create a WebGL shader.");
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(shader) ?? "unknown error";
        gl.deleteShader(shader);
        throw new Error("WebGL shader failed to compile: " + log);
    }
    return shader;
}

function program(
    gl: WebGL2RenderingContext,
    vert: string,
    frag: string,
): WebGLProgram {
    const vs = compile(gl, gl.VERTEX_SHADER, vert);
    const fs = compile(gl, gl.FRAGMENT_SHADER, frag);
    const prog = gl.createProgram();
    if (!prog) throw new Error("Could not create a WebGL program.");
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        const log = gl.getProgramInfoLog(prog) ?? "unknown error";
        gl.deleteProgram(prog);
        throw new Error("WebGL program failed to link: " + log);
    }
    return prog;
}

function parseHex(hex: string): [number, number, number] {
    const v = hex.replace("#", "");
    const n = parseInt(v.length === 3 ? v.replace(/(.)/g, "$1$1") : v, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Cheap feature test used by the engine before switching renderers. */
export function supportsWebGL2(): boolean {
    try {
        return !!document.createElement("canvas").getContext("webgl2");
    } catch {
        return false;
    }
}

export class WebGLRenderer implements Renderer {
    readonly kind: RendererKind = "webgl";

    private readonly canvas: HTMLCanvasElement;
    private readonly gl: WebGL2RenderingContext;
    private readonly bg: [number, number, number];

    private readonly pointProgram: WebGLProgram;
    private readonly quadProgram: WebGLProgram;
    private readonly pointVao: WebGLVertexArrayObject;
    private readonly quadVao: WebGLVertexArrayObject;
    private readonly posBuffer: WebGLBuffer;
    private readonly colorBuffer: WebGLBuffer;
    private readonly quadBuffer: WebGLBuffer;

    private readonly uRes: WebGLUniformLocation | null;
    private readonly uDpr: WebGLUniformLocation | null;
    private readonly uColor: WebGLUniformLocation | null;

    private dpr = 1;
    private cssWidth = 0;
    private cssHeight = 0;
    private count = 0;
    private trail = 0.3;
    private posData = new Float32Array(0);
    private colorData = new Uint8Array(0);

    constructor(canvas: HTMLCanvasElement, background: string) {
        this.canvas = canvas;
        this.bg = parseHex(background);

        const gl = canvas.getContext("webgl2", {
            alpha: false,
            antialias: false,
            depth: false,
            stencil: false,
            powerPreference: "high-performance",
        });
        if (!gl) throw new Error("WebGL2 is not available in this browser.");
        this.gl = gl;

        this.pointProgram = program(gl, POINT_VERT, POINT_FRAG);
        this.quadProgram = program(gl, QUAD_VERT, QUAD_FRAG);
        this.uRes = gl.getUniformLocation(this.pointProgram, "uRes");
        this.uDpr = gl.getUniformLocation(this.pointProgram, "uDpr");
        this.uColor = gl.getUniformLocation(this.quadProgram, "uColor");

        const posBuffer = gl.createBuffer();
        const colorBuffer = gl.createBuffer();
        const quadBuffer = gl.createBuffer();
        const pointVao = gl.createVertexArray();
        const quadVao = gl.createVertexArray();
        if (!posBuffer || !colorBuffer || !quadBuffer || !pointVao || !quadVao) {
            throw new Error("Could not allocate WebGL buffers.");
        }
        this.posBuffer = posBuffer;
        this.colorBuffer = colorBuffer;
        this.quadBuffer = quadBuffer;
        this.pointVao = pointVao;
        this.quadVao = quadVao;

        gl.bindVertexArray(this.pointVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuffer);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 12, 0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 12, 8);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, 3, gl.UNSIGNED_BYTE, true, 3, 0);

        gl.bindVertexArray(this.quadVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
        gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
            gl.STATIC_DRAW,
        );
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
        gl.bindVertexArray(null);

        // Standard alpha blending everywhere — same as Canvas2D fill().
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }

    resize(width: number, height: number, dpr: number): void {
        if (width <= 0 || height <= 0) return;
        this.cssWidth = width;
        this.cssHeight = height;
        this.dpr = Math.max(0.5, Math.min(dpr, 3));
        const ratio = this.dpr;
        this.canvas.width = Math.max(1, Math.round(width * ratio));
        this.canvas.height = Math.max(1, Math.round(height * ratio));
        // Keep the CSS box at 100 % of #stage so the canvas always spans the
        // full parent regardless of how the drawing buffer was sized.
        this.canvas.style.width = "100%";
        this.canvas.style.height = "100%";
        this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }

    setParticles(
        colors: Uint32Array,
        _palette: string[],
        _buckets: Uint8Array,
        count: number,
    ): void {
        const gl = this.gl;
        this.count = count;

        if (this.posData.length < count * 3) {
            this.posData = new Float32Array(count * 3);
        }
        if (this.colorData.length < count * 3) {
            this.colorData = new Uint8Array(count * 3);
        }

        const rgb = this.colorData;
        for (let i = 0; i < count; i++) {
            const c = colors[i] ?? 0xffffff;
            const o = i * 3;
            rgb[o] = (c >> 16) & 255;
            rgb[o + 1] = (c >> 8) & 255;
            rgb[o + 2] = c & 255;
        }

        gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
        gl.bufferData(
            gl.ARRAY_BUFFER,
            rgb.subarray(0, count * 3),
            gl.STATIC_DRAW,
        );
    }

    setTrail(trail: number): void {
        this.trail = Math.min(1, Math.max(0.04, trail));
    }

    draw(x: Float32Array, y: Float32Array, sizes: Float32Array): void {
        const gl = this.gl;
        const n = this.count;

        // Pack (x, y, size) into one interleaved array.
        const data = this.posData;
        for (let i = 0; i < n; i++) {
            const o = i * 3;
            data[o] = x[i];
            data[o + 1] = y[i];
            data[o + 2] = sizes[i];
        }

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);

        // 1. Trail fade — fullscreen quad in bg colour at alpha=trail.
        //    Same semantics as the Canvas2D fillRect(rgba(bg, trail)).
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(this.quadProgram);
        gl.bindVertexArray(this.quadVao);
        gl.uniform4f(
            this.uColor,
            this.bg[0],
            this.bg[1],
            this.bg[2],
            this.trail,
        );
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        // 2. Points — exact per-particle RGB, soft round disc, standard
        //    alpha blend. No additive, no framebuffer trail.
        if (n > 0) {
            gl.useProgram(this.pointProgram);
            // uRes is the *CSS* pixel size: particle positions live in CSS
            // coordinates, so the vertex shader must map from CSS units to
            // clip space regardless of the renderer's chosen device scale.
            gl.uniform2f(this.uRes, this.cssWidth, this.cssHeight);
            gl.uniform1f(this.uDpr, this.dpr);
            gl.bindVertexArray(this.pointVao);
            gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuffer);
            gl.bufferData(
                gl.ARRAY_BUFFER,
                data.subarray(0, n * 3),
                gl.DYNAMIC_DRAW,
            );
            gl.drawArrays(gl.POINTS, 0, n);
        }
    }

    destroy(): void {
        const gl = this.gl;
        gl.deleteBuffer(this.posBuffer);
        gl.deleteBuffer(this.colorBuffer);
        gl.deleteBuffer(this.quadBuffer);
        gl.deleteVertexArray(this.pointVao);
        gl.deleteVertexArray(this.quadVao);
        gl.deleteProgram(this.pointProgram);
        gl.deleteProgram(this.quadProgram);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
}
