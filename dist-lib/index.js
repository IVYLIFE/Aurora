var ut = Object.defineProperty;
var dt = (e, t, i) => t in e ? ut(e, t, { enumerable: !0, configurable: !0, writable: !0, value: i }) : e[t] = i;
var h = (e, t, i) => dt(e, typeof t != "symbol" ? t + "" : t, i);
const pt = `#version 300 es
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
}`, ft = `#version 300 es
precision highp float;
in vec3 vColor;
out vec4 outColor;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d2 = dot(p, p);
  if (d2 > 1.0) discard;
  float alpha = 1.0 - smoothstep(0.65, 1.0, d2);
  outColor = vec4(vColor, alpha);
}`, gt = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aQuad;
void main() {
  gl_Position = vec4(aQuad, 0.0, 1.0);
}`, mt = `#version 300 es
precision highp float;
uniform vec4 uColor;
out vec4 outColor;
void main() {
  outColor = uColor;
}`;
function et(e, t, i) {
  const s = e.createShader(t);
  if (!s) throw new Error("Could not create a WebGL shader.");
  if (e.shaderSource(s, i), e.compileShader(s), !e.getShaderParameter(s, e.COMPILE_STATUS)) {
    const n = e.getShaderInfoLog(s) ?? "unknown error";
    throw e.deleteShader(s), new Error("WebGL shader failed to compile: " + n);
  }
  return s;
}
function it(e, t, i) {
  const s = et(e, e.VERTEX_SHADER, t), n = et(e, e.FRAGMENT_SHADER, i), r = e.createProgram();
  if (!r) throw new Error("Could not create a WebGL program.");
  if (e.attachShader(r, s), e.attachShader(r, n), e.linkProgram(r), e.deleteShader(s), e.deleteShader(n), !e.getProgramParameter(r, e.LINK_STATUS)) {
    const a = e.getProgramInfoLog(r) ?? "unknown error";
    throw e.deleteProgram(r), new Error("WebGL program failed to link: " + a);
  }
  return r;
}
function yt(e) {
  const t = e.replace("#", ""), i = parseInt(t.length === 3 ? t.replace(/(.)/g, "$1$1") : t, 16);
  return [(i >> 16 & 255) / 255, (i >> 8 & 255) / 255, (i & 255) / 255];
}
function st() {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return !1;
  }
}
class wt {
  constructor(t, i) {
    h(this, "kind", "webgl");
    h(this, "canvas");
    h(this, "gl");
    h(this, "bg");
    h(this, "pointProgram");
    h(this, "quadProgram");
    h(this, "pointVao");
    h(this, "quadVao");
    h(this, "posBuffer");
    h(this, "colorBuffer");
    h(this, "quadBuffer");
    h(this, "uRes");
    h(this, "uDpr");
    h(this, "uColor");
    h(this, "dpr", 1);
    h(this, "count", 0);
    h(this, "trail", 0.3);
    h(this, "posData", new Float32Array(0));
    h(this, "colorData", new Uint8Array(0));
    this.canvas = t, this.bg = yt(i);
    const s = t.getContext("webgl2", {
      alpha: !1,
      antialias: !1,
      depth: !1,
      stencil: !1,
      powerPreference: "high-performance"
    });
    if (!s) throw new Error("WebGL2 is not available in this browser.");
    this.gl = s, this.pointProgram = it(s, pt, ft), this.quadProgram = it(s, gt, mt), this.uRes = s.getUniformLocation(this.pointProgram, "uRes"), this.uDpr = s.getUniformLocation(this.pointProgram, "uDpr"), this.uColor = s.getUniformLocation(this.quadProgram, "uColor");
    const n = s.createBuffer(), r = s.createBuffer(), a = s.createBuffer(), c = s.createVertexArray(), l = s.createVertexArray();
    if (!n || !r || !a || !c || !l)
      throw new Error("Could not allocate WebGL buffers.");
    this.posBuffer = n, this.colorBuffer = r, this.quadBuffer = a, this.pointVao = c, this.quadVao = l, s.bindVertexArray(this.pointVao), s.bindBuffer(s.ARRAY_BUFFER, this.posBuffer), s.enableVertexAttribArray(0), s.vertexAttribPointer(0, 2, s.FLOAT, !1, 12, 0), s.enableVertexAttribArray(1), s.vertexAttribPointer(1, 1, s.FLOAT, !1, 12, 8), s.bindBuffer(s.ARRAY_BUFFER, this.colorBuffer), s.enableVertexAttribArray(2), s.vertexAttribPointer(2, 3, s.UNSIGNED_BYTE, !0, 3, 0), s.bindVertexArray(this.quadVao), s.bindBuffer(s.ARRAY_BUFFER, this.quadBuffer), s.bufferData(
      s.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      s.STATIC_DRAW
    ), s.enableVertexAttribArray(0), s.vertexAttribPointer(0, 2, s.FLOAT, !1, 8, 0), s.bindVertexArray(null), s.disable(s.DEPTH_TEST), s.disable(s.CULL_FACE), s.enable(s.BLEND), s.blendFunc(s.SRC_ALPHA, s.ONE_MINUS_SRC_ALPHA);
  }
  resize(t, i, s) {
    if (t <= 0 || i <= 0) return;
    this.dpr = Math.max(0.5, Math.min(s, 3));
    const n = this.dpr;
    this.canvas.width = Math.max(1, Math.round(t * n)), this.canvas.height = Math.max(1, Math.round(i * n)), this.canvas.style.width = "100%", this.canvas.style.height = "100%", this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }
  setParticles(t, i, s, n) {
    const r = this.gl;
    this.count = n, this.posData.length < n * 3 && (this.posData = new Float32Array(n * 3)), this.colorData.length < n * 3 && (this.colorData = new Uint8Array(n * 3));
    const a = this.colorData;
    for (let c = 0; c < n; c++) {
      const l = t[c] ?? 16777215, p = c * 3;
      a[p] = l >> 16 & 255, a[p + 1] = l >> 8 & 255, a[p + 2] = l & 255;
    }
    r.bindBuffer(r.ARRAY_BUFFER, this.colorBuffer), r.bufferData(
      r.ARRAY_BUFFER,
      a.subarray(0, n * 3),
      r.STATIC_DRAW
    );
  }
  setTrail(t) {
    this.trail = Math.min(1, Math.max(0.04, t));
  }
  draw(t, i, s) {
    const n = this.gl, r = this.count, a = this.posData;
    for (let c = 0; c < r; c++) {
      const l = c * 3;
      a[l] = t[c], a[l + 1] = i[c], a[l + 2] = s[c];
    }
    n.bindFramebuffer(n.FRAMEBUFFER, null), n.viewport(0, 0, this.canvas.width, this.canvas.height), n.enable(n.BLEND), n.blendFunc(n.SRC_ALPHA, n.ONE_MINUS_SRC_ALPHA), n.useProgram(this.quadProgram), n.bindVertexArray(this.quadVao), n.uniform4f(
      this.uColor,
      this.bg[0],
      this.bg[1],
      this.bg[2],
      this.trail
    ), n.drawArrays(n.TRIANGLE_STRIP, 0, 4), r > 0 && (n.useProgram(this.pointProgram), n.uniform2f(this.uRes, this.canvas.width, this.canvas.height), n.uniform1f(this.uDpr, this.dpr), n.bindVertexArray(this.pointVao), n.bindBuffer(n.ARRAY_BUFFER, this.posBuffer), n.bufferData(
      n.ARRAY_BUFFER,
      a.subarray(0, r * 3),
      n.DYNAMIC_DRAW
    ), n.drawArrays(n.POINTS, 0, r));
  }
  destroy() {
    const t = this.gl;
    t.deleteBuffer(this.posBuffer), t.deleteBuffer(this.colorBuffer), t.deleteBuffer(this.quadBuffer), t.deleteVertexArray(this.pointVao), t.deleteVertexArray(this.quadVao), t.deleteProgram(this.pointProgram), t.deleteProgram(this.quadProgram), t.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
const A = (e, t, i) => e < t ? t : e > i ? i : e;
function _(e) {
  let t = e >>> 0;
  return () => {
    t = t + 1831565813 >>> 0;
    let i = t;
    return i = Math.imul(i ^ i >>> 15, i | 1), i ^= i + Math.imul(i ^ i >>> 7, i | 61), ((i ^ i >>> 14) >>> 0) / 4294967296;
  };
}
function nt(e) {
  return e = (e | e << 8) & 16711935, e = (e | e << 4) & 252645135, e = (e | e << 2) & 858993459, e = (e | e << 1) & 1431655765, e;
}
function rt(e, t) {
  const i = A(Math.round(e * 255), 0, 255), s = A(Math.round(t * 255), 0, 255);
  return nt(i) << 1 | nt(s);
}
const j = 65536;
function ot(e, t) {
  const i = new Uint32Array(j + 1);
  for (let r = 0; r < t; r++) i[e[r] & 65535]++;
  let s = 0;
  for (let r = 0; r < j; r++) {
    const a = i[r];
    i[r] = s, s += a;
  }
  i[j] = s;
  const n = new Uint32Array(t);
  for (let r = 0; r < t; r++)
    n[i[e[r] & 65535]++] = r;
  return n;
}
function vt(e) {
  return "#" + (e & 16777215).toString(16).padStart(6, "0");
}
function Mt(e, t = 28) {
  const i = /* @__PURE__ */ new Map();
  for (let r = 0; r < e.length; r++) {
    const a = e[r], c = a >> 16 & 255, l = a >> 8 & 255, p = a & 255, o = (c * 5 >> 8) * 25 + (l * 5 >> 8) * 5 + (p * 5 >> 8), g = i.get(o);
    g ? (g.n++, g.r += c, g.g += l, g.b += p) : i.set(o, { n: 1, r: c, g: l, b: p });
  }
  const s = [...i.values()].sort((r, a) => a.n - r.n).slice(0, t).map((r) => {
    const a = Math.round(r.r / r.n), c = Math.round(r.g / r.n), l = Math.round(r.b / r.n);
    return a << 16 | c << 8 | l;
  });
  if (s.length === 0)
    return { colors: [16777215], sampleIndex: new Uint8Array(e.length) };
  const n = new Uint8Array(e.length);
  for (let r = 0; r < e.length; r++) {
    const a = e[r], c = a >> 16 & 255, l = a >> 8 & 255, p = a & 255;
    let o = 0, g = 1 / 0;
    for (let m = 0; m < s.length; m++) {
      const u = s[m], f = c - (u >> 16 & 255), d = l - (u >> 8 & 255), y = p - (u & 255), v = f * f + d * d + y * y;
      v < g && (g = v, o = m);
    }
    n[r] = o;
  }
  return { colors: s, sampleIndex: n };
}
function at(e, t, i, s = 640) {
  if (!t || !i) throw new Error("That image has no pixels.");
  const n = Math.max(80, Math.min(1400, Math.round(s))), r = Math.min(1, n / Math.max(t, i)), a = Math.max(1, Math.round(t * r)), c = Math.max(1, Math.round(i * r)), l = document.createElement("canvas");
  l.width = a, l.height = c;
  const p = l.getContext("2d", { willReadFrequently: !0 });
  if (!p) throw new Error("Canvas 2D is not available in this browser.");
  p.drawImage(e, 0, 0, a, c);
  let o;
  try {
    o = p.getImageData(0, 0, a, c).data;
  } catch {
    throw new Error("That image is not readable here (CORS). Try uploading a file instead.");
  }
  const g = [0, a - 1, (c - 1) * a, c * a - 1];
  let m = 0, u = 0, f = 0, d = !0;
  for (const b of g) {
    const S = b * 4;
    if (o[S + 3] < 200) {
      d = !1;
      break;
    }
    m += o[S], u += o[S + 1], f += o[S + 2];
  }
  if (d) {
    m /= 4, u /= 4, f /= 4;
    for (const b of g) {
      const S = b * 4;
      if (Math.abs(o[S] - m) > 22 || Math.abs(o[S + 1] - u) > 22 || Math.abs(o[S + 2] - f) > 22) {
        d = !1;
        break;
      }
    }
  }
  const y = d ? 26 : 0, v = y * y;
  let w = 0;
  for (let b = 0; b < o.length; b += 4)
    if (!(o[b + 3] < 32) && !(o[b] + o[b + 1] + o[b + 2] < 8)) {
      if (d) {
        const S = o[b] - m, E = o[b + 1] - u, k = o[b + 2] - f;
        if (S * S + E * E + k * k < v) continue;
      }
      w++;
    }
  if (w === 0) throw new Error("No visible pixels found in that image.");
  const x = new Float32Array(w), P = new Float32Array(w), L = new Uint32Array(w);
  let F = 0;
  for (let b = 0; b < c; b++)
    for (let S = 0; S < a; S++) {
      const E = (b * a + S) * 4;
      if (o[E + 3] < 32) continue;
      const k = o[E], I = o[E + 1], z = o[E + 2];
      if (!(k + I + z < 8)) {
        if (d) {
          const N = k - m, G = I - u, Q = z - f;
          if (N * N + G * G + Q * Q < v) continue;
        }
        x[F] = (S + 0.5) / a, P[F] = (b + 0.5) / c, L[F] = k << 16 | I << 8 | z, F++;
      }
    }
  return { width: a, height: c, u: x, v: P, color: L, count: F };
}
async function xt(e) {
  if (typeof e == "string") {
    const t = new Image();
    return t.crossOrigin = "anonymous", t.src = e, await t.decode(), {
      source: t,
      width: t.naturalWidth,
      height: t.naturalHeight,
      dispose: () => {
      }
    };
  }
  if (e instanceof Blob) {
    const t = await createImageBitmap(e, { imageOrientation: "from-image" });
    return {
      source: t,
      width: t.width,
      height: t.height,
      dispose: () => t.close()
    };
  }
  return e instanceof HTMLImageElement ? (e.complete || await e.decode(), {
    source: e,
    width: e.naturalWidth,
    height: e.naturalHeight,
    dispose: () => {
    }
  }) : {
    source: e,
    width: e.width,
    height: e.height,
    dispose: () => {
    }
  };
}
function bt(e) {
  return e instanceof HTMLCanvasElement ? (getComputedStyle(e).position === "static" && (e.style.position = "relative"), e.parentElement ?? e) : (getComputedStyle(e).position === "static" && (e.style.position = "relative"), e);
}
const K = 1 / 60, ht = 3, $ = 1500, ct = 3e5, St = 0.7548776662466927, At = 0.5698402909980532, Pt = 2.6, Et = 20, Rt = 4, Ct = 2200 * 2200, Ft = 2200, kt = 9, Lt = 8.5, Tt = 5e-4;
function _t(e) {
  e.prototype.resolveCount = function() {
    if (!this.autoCount)
      return typeof this.options.count == "number" ? A(Math.round(this.options.count), $, ct) : this.count || $;
    const t = Math.max(1, this.width * this.height);
    if (this.renderer.kind === "webgl") {
      const i = (navigator.hardwareConcurrency || 8) <= 4;
      return A(
        Math.round(t / (i ? 16 : 3.5)),
        12e3,
        i ? 9e4 : 3e5
      );
    }
    return A(Math.round(t / 30), 6e3, 55e3);
  }, e.prototype.allocate = function(t, i = this.autoCount) {
    const s = A(Math.round(t), $, ct), n = this.count, r = {
      x: this.x,
      y: this.y,
      vx: this.vx,
      vy: this.vy,
      tu: this.tu,
      tv: this.tv,
      iu: this.iu,
      iv: this.iv,
      bucket: this.bucket,
      colors: this.colors,
      phase: this.phase,
      baseSizes: this.baseSizes
    };
    this.x = new Float32Array(s), this.y = new Float32Array(s), this.vx = new Float32Array(s), this.vy = new Float32Array(s), this.tx = new Float32Array(s), this.ty = new Float32Array(s), this.tu = new Float32Array(s), this.tv = new Float32Array(s), this.ix = new Float32Array(s), this.iy = new Float32Array(s), this.iu = new Float32Array(s), this.iv = new Float32Array(s), this.bucket = new Uint8Array(s), this.colors = new Uint32Array(s), this.phase = new Float32Array(s), this.baseSizes = new Float32Array(s), this.sizes = new Float32Array(s);
    const a = _(1367130551 ^ s), c = Math.min(n, s), l = this.renderer.kind === "webgl", p = l ? 1.4 : 1.25;
    for (let o = 0; o < s; o++) {
      const g = (o * St + 0.31) % 1, m = (o * At + 0.57) % 1;
      this.iu[o] = g, this.iv[o] = m, o < c && n > 0 ? (this.x[o] = r.x[o], this.y[o] = r.y[o], this.vx[o] = r.vx[o], this.vy[o] = r.vy[o], this.tu[o] = r.tu[o], this.tv[o] = r.tv[o], this.bucket[o] = r.bucket[o], this.colors[o] = r.colors[o], this.phase[o] = r.phase[o], this.baseSizes[o] = r.baseSizes[o], this.ix[o] = r.iu[o] * this.width, this.iy[o] = r.iv[o] * this.height, this.iu[o] = r.iu[o], this.iv[o] = r.iv[o]) : (this.x[o] = g * this.width, this.y[o] = m * this.height, this.vx[o] = (a() - 0.5) * 20, this.vy[o] = (a() - 0.5) * 20, this.phase[o] = a(), this.baseSizes[o] = p + a() * (l ? 1.5 : 1.75), this.ix[o] = this.x[o], this.iy[o] = this.y[o]), this.tx[o] = this.x[o], this.ty[o] = this.y[o], this.sizes[o] = this.baseSizes[o] * this.sizeScale;
    }
    this.count = s, this.autoCount = i, this.updateIdleTargets();
  };
}
function It(e) {
  e.prototype.applySamples = function(t = 0) {
    const i = this.samples;
    if (!i || this.count === 0) return;
    const s = this.count, n = i.count;
    let r = null, a = [];
    if (this.renderer.kind === "canvas2d" && (r = Mt(i.color, 28), a = r.colors.map(vt)), !this.sampleOrder || this.sampleOrder.length !== n) {
      const d = new Uint32Array(n);
      for (let y = 0; y < n; y++) d[y] = rt(i.u[y], i.v[y]);
      this.sampleOrder = ot(d, n);
    }
    let c = this.sampleOrder;
    if (t) {
      const d = Uint32Array.from(this.sampleOrder), y = _(t);
      for (let v = d.length - 1; v > 0; v--) {
        const w = y() * (v + 1) | 0, x = d[v];
        d[v] = d[w], d[w] = x;
      }
      c = d;
    }
    const l = new Uint32Array(s);
    for (let d = 0; d < s; d++)
      l[d] = rt(
        A(this.x[d] / this.width, 0, 1),
        A(this.y[d] / this.height, 0, 1)
      );
    const p = ot(l, s), o = _(10855845 ^ s), g = s >= n, m = (g ? 0.7 : 0.35) / i.width, u = (g ? 0.7 : 0.35) / i.height, f = n / s;
    for (let d = 0; d < s; d++) {
      const y = p[d], v = g ? Math.min(n - 1, Math.floor(d * n / s)) : Math.min(n - 1, Math.floor((d + o()) * f)), w = c[v];
      this.tu[y] = i.u[w] + (o() - 0.5) * m, this.tv[y] = i.v[w] + (o() - 0.5) * u, this.colors[y] = i.color[w], r && (this.bucket[y] = r.sampleIndex[w]);
    }
    this.layoutTargets(), this.renderer.setParticles(this.colors, a, this.bucket, s);
  }, e.prototype.layoutTargets = function() {
    const t = this.samples;
    if (!t) {
      this.tx.set(this.x), this.ty.set(this.y);
      return;
    }
    const i = Math.max(1, this.width - this.insets.left - this.insets.right), s = Math.max(1, this.height - this.insets.top - this.insets.bottom), n = Math.min(i / t.width, s / t.height), r = t.width * n, a = t.height * n, c = this.insets.left + (i - r) / 2, l = this.insets.top + (s - a) / 2;
    this.centerX = c + r / 2, this.centerY = l + a / 2;
    for (let p = 0; p < this.count; p++)
      this.tx[p] = c + this.tu[p] * r, this.ty[p] = l + this.tv[p] * a;
  }, e.prototype.updateIdleTargets = function() {
    const t = Math.max(8, this.width * 0.02), i = Math.max(8, this.height * 0.02), s = this.width - t * 2, n = this.height - i * 2;
    for (let r = 0; r < this.count; r++)
      this.ix[r] = t + this.iu[r] * s, this.iy[r] = i + this.iv[r] * n;
  };
}
function Ut(e) {
  e.prototype.update = function(t) {
    this.elapsed += t;
    const i = this.held || this.latched ? 1 : 0, s = i > this.formWeight ? kt : Lt;
    this.formWeight += (i - this.formWeight) * (1 - Math.exp(-s * t)), Math.abs(i - this.formWeight) < Tt && (this.formWeight = i), this.scatterPulse *= Math.exp(-2.6 * t), this.scatterPulse < 2e-3 && (this.scatterPulse = 0);
    const { x: n, y: r, vx: a, vy: c, tx: l, ty: p, ix: o, iy: g, phase: m } = this, u = this.count, f = this.formWeight, d = 1 - f, y = this.spring, v = this.scatterPulse * d, w = this.damping * (0.14 + 0.86 * f) + Rt * v, x = Math.exp(-w * t), P = this.drift * d, L = (Pt + Et * v) * d, F = this.elapsed, b = this.width, S = this.height, E = this.currentMotionMode(), k = this.pointerActive && this.pointerStrength > 0 && !this.held && d > 0.01, I = this.pointerX, z = this.pointerY, N = this.pointerRadius, G = N * N, Q = this.pointerStrength * d * d;
    for (let M = 0; M < u; M++) {
      let U = (l[M] - n[M]) * y * f, B = (p[M] - r[M]) * y * f;
      if (d > 1e-3) {
        const R = L * (0.5 + m[M] * 1.1);
        if (U += (o[M] - n[M]) * R, B += (g[M] - r[M]) * R, P > 1e-3) {
          const T = m[M] * Math.PI * 2, H = P * (0.55 + m[M] * 0.9), C = 0.55 + m[M] * 0.55;
          U += Math.cos(F * C + T) * H, B += Math.sin(F * (C * 0.78) + T * 1.7) * H;
        }
        n[M] < 18 ? U += (18 - n[M]) * 6 * d : n[M] > b - 18 && (U -= (n[M] - (b - 18)) * 6 * d), r[M] < 18 ? B += (18 - r[M]) * 6 * d : r[M] > S - 18 && (B -= (r[M] - (S - 18)) * 6 * d);
      }
      if (k) {
        const R = I - n[M], T = z - r[M], H = R * R + T * T;
        if (H < G) {
          const C = Math.sqrt(H) + 1e-4, tt = 1 - C / N, D = tt * tt * Q;
          E === 0 ? (U += R / C * D, B += T / C * D) : E === 1 ? (U -= R / C * D, B -= T / C * D) : E === 2 && (U += -T / C * D + R / C * D * 0.25, B += R / C * D + T / C * D * 0.25);
        }
      }
      let W = (a[M] + U * t) * x, Y = (c[M] + B * t) * x;
      const Z = W * W + Y * Y;
      if (Z > Ct) {
        const R = Ft / Math.sqrt(Z);
        W *= R, Y *= R;
      }
      a[M] = W, c[M] = Y, n[M] += W * t, r[M] += Y * t;
    }
  }, e.prototype.applyImpulse = function() {
    const { x: t, y: i, vx: s, vy: n, ix: r, iy: a, phase: c } = this, l = this.count, p = this.centerX || this.width * 0.5, o = this.centerY || this.height * 0.5, g = Math.max(this.width, this.height);
    this.scatterPulse = 1;
    const m = _(this.scatterSeed || 12648430), u = this.scatterSwirl, f = this.scatterSpeedScale, d = g * 0.18, y = this.pointerVx * 0.7, v = this.pointerVy * 0.7;
    this.pointerVx = 0, this.pointerVy = 0;
    for (let w = 0; w < l; w++) {
      let x = (r[w] - t[w]) * 0.8 + (t[w] - p) * 0.55, P = (a[w] - i[w]) * 0.8 + (i[w] - o) * 0.55, L = Math.sqrt(x * x + P * P);
      if (L < 1) {
        const I = m() * Math.PI * 2;
        x = Math.cos(I), P = Math.sin(I), L = 1;
      }
      const F = x / L, b = P / L, S = g * (0.5 + c[w] * 0.7) * f, E = (c[w] - 0.5) * 0.8 + u * c[w], k = (m() - 0.5) * d;
      s[w] = F * S - b * S * E + k + y, n[w] = b * S + F * S * E + (m() - 0.5) * d + v;
    }
  };
}
function Bt(e) {
  const t = e.replace("#", ""), i = parseInt(t.length === 3 ? t.replace(/(.)/g, "$1$1") : t, 16);
  return { r: i >> 16 & 255, g: i >> 8 & 255, b: i & 255 };
}
class Dt {
  constructor(t, i) {
    h(this, "kind", "canvas2d");
    h(this, "canvas");
    h(this, "ctx");
    h(this, "bg");
    h(this, "width", 0);
    h(this, "height", 0);
    h(this, "trail", 0.3);
    h(this, "palette", []);
    h(this, "buckets", []);
    this.canvas = t, this.bg = Bt(i);
    const s = t.getContext("2d", { alpha: !1, desynchronized: !0 });
    if (!s) throw new Error("Canvas 2D is not available in this browser.");
    this.ctx = s;
  }
  resize(t, i, s) {
    if (t <= 0 || i <= 0) return;
    this.width = t, this.height = i;
    const n = Math.max(0.5, Math.min(s, 3));
    this.canvas.width = Math.max(1, Math.round(t * n)), this.canvas.height = Math.max(1, Math.round(i * n)), this.ctx.setTransform(n, 0, 0, n, 0, 0), this.fillFull();
  }
  setParticles(t, i, s, n) {
    this.palette = i;
    const r = i.map(() => []);
    for (let a = 0; a < n; a++) {
      const c = s[a];
      c < r.length && r[c].push(a);
    }
    this.buckets = r.map((a) => Uint32Array.from(a));
  }
  setTrail(t) {
    this.trail = Math.min(1, Math.max(0.06, t));
  }
  draw(t, i, s) {
    const n = this.ctx;
    n.globalCompositeOperation = "source-over", this.trail >= 1 ? n.fillStyle = `rgb(${this.bg.r},${this.bg.g},${this.bg.b})` : n.fillStyle = `rgba(${this.bg.r},${this.bg.g},${this.bg.b},${this.trail})`, n.fillRect(0, 0, this.width, this.height);
    for (let r = 0; r < this.buckets.length; r++) {
      const a = this.buckets[r];
      if (a.length !== 0) {
        n.beginPath();
        for (let c = 0; c < a.length; c++) {
          const l = a[c], p = Math.max(0.32, s[l] * 0.5);
          n.moveTo(t[l] + p, i[l]), n.arc(t[l], i[l], p, 0, Math.PI * 2);
        }
        n.globalAlpha = 1, n.fillStyle = this.palette[r], n.fill();
      }
    }
  }
  destroy() {
    this.buckets = [], this.palette = [];
  }
  fillFull() {
    this.ctx.fillStyle = `rgb(${this.bg.r},${this.bg.g},${this.bg.b})`, this.ctx.fillRect(0, 0, this.width, this.height);
  }
}
function Vt(e) {
  e.prototype.dpr = function() {
    return this.renderScale === "auto" ? 1 : A(this.renderScale, 0.5, 3);
  }, e.prototype.createCanvas = function() {
    const t = document.createElement("canvas");
    return t.className = "swarm-canvas", t.setAttribute("aria-hidden", "true"), t.style.cssText = "position:absolute;inset:0;display:block;width:100%;height:100%;touch-action:none;user-select:none;-webkit-user-select:none;", this.container.appendChild(t), t;
  }, e.prototype.createRenderer = function(t) {
    return t === "webgl" ? new wt(this.stage, this.background) : new Dt(this.stage, this.background);
  };
}
function Ot(e) {
  e.prototype.tick = function(t) {
    if (!this.running) return;
    this.raf = requestAnimationFrame((r) => this.tick(r)), this.lastTime === 0 && (this.lastTime = t);
    let i = (t - this.lastTime) / 1e3;
    if (this.lastTime = t, i > 0.1 && (i = 0.1), i <= 0) return;
    if (i < 0.2) {
      const r = 1 / i;
      this.fps += (r - this.fps) * 0.08;
    }
    this.accumulator += i;
    let s = 0;
    for (; this.accumulator >= K && s < ht; )
      this.update(K), this.accumulator -= K, s++;
    s === ht && (this.accumulator = 0), this.renderer.draw(this.x, this.y, this.sizes);
    const n = this.renderer.kind === "webgl" ? 24e3 : $;
    this.autoQuality && this.samples && !this.held && !this.latched && this.formWeight < 0.25 && t - this.lastQualityCheck > 1e3 && this.fps < 90 && this.degradeSteps < 4 && this.count > n && (this.lastQualityCheck = t, this.degradeSteps++, this.setCount(
      Math.max(n, Math.round(this.count * 0.66 / 500) * 500)
    ), this.options.onQualityChange?.(this.count));
  }, e.prototype.start = function() {
    this.running || this.destroyed || (this.running = !0, this.lastTime = 0, this.accumulator = 0, this.raf = requestAnimationFrame((t) => this.tick(t)));
  }, e.prototype.pause = function() {
    this.running = !1, this.raf && cancelAnimationFrame(this.raf), this.raf = 0;
  }, e.prototype.syncRunning = function() {
    this.visible && this.inView && !this.destroyed ? this.start() : this.pause();
  }, e.prototype.emitState = function() {
    const t = {
      held: this.held,
      latched: this.latched,
      form: this.formWeight
    };
    this.options.onState?.(t);
  }, e.prototype.destroy = function() {
    this.destroyed || (this.destroyed = !0, this.pause(), this.observer.disconnect(), this.unbindStage(), window.removeEventListener("pointerup", this.windowEvents.pointerUp), document.removeEventListener(
      "visibilitychange",
      this.windowEvents.visibility
    ), this.renderer.destroy(), this.stage.remove(), this.image?.dispose(), this.image = null);
  };
}
function qt(e) {
  e.prototype.bindStage = function() {
    this.bound || (this.bound = !0, this.stage.addEventListener("pointerdown", this.stageEvents.down), this.stage.addEventListener("pointermove", this.stageEvents.move), this.stage.addEventListener("pointerup", this.stageEvents.up), this.stage.addEventListener("pointercancel", this.stageEvents.up), this.stage.addEventListener("pointerleave", this.stageEvents.leave), this.observer.observe(this.stage));
  }, e.prototype.unbindStage = function() {
    this.bound && (this.bound = !1, this.stage.removeEventListener("pointerdown", this.stageEvents.down), this.stage.removeEventListener("pointermove", this.stageEvents.move), this.stage.removeEventListener("pointerup", this.stageEvents.up), this.stage.removeEventListener("pointercancel", this.stageEvents.up), this.stage.removeEventListener("pointerleave", this.stageEvents.leave), this.observer.unobserve(this.stage));
  }, e.prototype.updatePointer = function(t) {
    const i = this.stage.getBoundingClientRect(), s = t.clientX - i.left, n = t.clientY - i.top, r = performance.now(), a = (r - this.pointerLastT) / 1e3;
    if (a > 0 && a < 0.5) {
      const c = (s - this.pointerLastX) / a, l = (n - this.pointerLastY) / a, p = Math.max(-2500, Math.min(2500, c)), o = Math.max(-2500, Math.min(2500, l));
      this.pointerVx = this.pointerVx * 0.6 + p * 0.4, this.pointerVy = this.pointerVy * 0.6 + o * 0.4;
    }
    this.pointerX = s, this.pointerY = n, this.pointerLastX = s, this.pointerLastY = n, this.pointerLastT = r;
  }, e.prototype.onPointerDown = function(t) {
    if (!(t.pointerType === "mouse" && t.button !== 0)) {
      t.cancelable && t.preventDefault(), this.updatePointer(t), this.pointerActive = !0, this.setHeld(!0);
      try {
        this.stage.setPointerCapture(t.pointerId);
      } catch {
      }
    }
  }, e.prototype.onPointerMove = function(t) {
    this.updatePointer(t), this.pointerActive = !0;
  }, e.prototype.onPointerUp = function(t) {
    this.updatePointer(t), this.setHeld(!1), t.pointerType !== "mouse" && (this.pointerActive = !1);
  }, e.prototype.onWindowPointerUp = function() {
    this.setHeld(!1);
  }, e.prototype.onPointerLeave = function() {
    this.pointerActive = !1;
  }, e.prototype.onVisibilityChange = function() {
    this.visible = document.visibilityState === "visible", this.syncRunning();
  };
}
const Nt = Math.PI * (3 - Math.sqrt(5)), V = Math.PI * 2, lt = 6, J = [
  "Free",
  "Concentric",
  "Spiral",
  "Radial",
  "Swirl",
  "Shards"
];
function zt() {
  return {
    id: "Free",
    label: "Free",
    homes(e) {
      const t = e.count, i = e.width, s = e.height;
      for (let n = 0; n < t; n++)
        e.ix[n] = Math.random() * i, e.iy[n] = Math.random() * s;
    },
    impulse(e) {
      const { x: t, y: i, vx: s, vy: n, count: r } = e, a = r, c = Math.hypot(e.width, e.height);
      for (let l = 0; l < a; l++) {
        const p = Math.random() * V, o = c * (0.6 + Math.random() * 0.9);
        s[l] = Math.cos(p) * o + (Math.random() - 0.5) * c * 0.4, n[l] = Math.sin(p) * o + (Math.random() - 0.5) * c * 0.4;
        const g = e.centerX || e.width * 0.5, m = e.centerY || e.height * 0.5, u = t[l] - g, f = i[l] - m, d = Math.hypot(u, f) + 1e-4;
        s[l] += u / d * c * 0.05, n[l] += f / d * c * 0.05;
      }
    }
  };
}
function Wt() {
  return {
    id: "Concentric",
    label: "Concentric",
    homes(e) {
      const t = e.count, i = e.width, s = e.height, n = i * 0.5, r = s * 0.5, a = Math.min(i, s) * 0.5, c = Math.max(6, Math.round(Math.sqrt(t) * 1.1)), l = [];
      let p = 0;
      for (let f = 0; f < c; f++) {
        const d = 0.7 + 0.6 * (f / (c - 1) || 0), y = Math.round((f + 1) * t / (c * (c + 1) / 2) * d);
        l.push(y), p += y;
      }
      let o = t - p, g = 0;
      for (; o > 0; )
        l[g] += 1, g = (g + 1) % c, o--;
      const m = (f) => Math.sqrt((f + 0.5) / c) * a;
      let u = 0;
      for (let f = 0; f < c && u < t; f++) {
        const d = Math.min(l[f], t - u), y = m(f);
        for (let v = 0; v < d; v++) {
          const w = v / Math.max(1, d) * V + f * 0.27;
          e.ix[u] = n + Math.cos(w) * y, e.iy[u] = r + Math.sin(w) * y, u++;
        }
      }
      for (; u < t; u++) {
        const f = u / t * V;
        e.ix[u] = n + Math.cos(f) * a, e.iy[u] = r + Math.sin(f) * a;
      }
    },
    impulse(e) {
      const { x: t, y: i, vx: s, vy: n, phase: r, count: a } = e, c = _(e.scatterSeed || 12648430), l = a, p = e.centerX || e.width * 0.5, o = e.centerY || e.height * 0.5, g = Math.max(e.width, e.height), m = g * 0.16;
      for (let u = 0; u < l; u++) {
        const f = t[u] - p, d = i[u] - o, y = Math.sqrt(f * f + d * d) + 1e-4, v = -d / y, w = f / y, x = g * 0.18 + y * 2.4 * (0.6 + r[u] * 0.6);
        s[u] = v * x + (c() - 0.5) * m, n[u] = w * x + (c() - 0.5) * m;
      }
    }
  };
}
function Yt() {
  return {
    id: "Spiral",
    label: "Spiral",
    homes(e) {
      const t = e.count, i = e.width, s = e.height, n = i * 0.5, r = s * 0.5, a = Math.min(i, s) * 0.48, c = Math.sqrt(t);
      for (let l = 0; l < t; l++) {
        const p = l * Nt, o = Math.sqrt(l + 0.5) / c * a;
        e.ix[l] = n + Math.cos(p) * o, e.iy[l] = r + Math.sin(p) * o;
      }
    },
    impulse(e) {
      const { x: t, y: i, vx: s, vy: n, phase: r, count: a } = e, c = _(e.scatterSeed || 12648430), l = a, p = e.centerX || e.width * 0.5, o = e.centerY || e.height * 0.5, g = Math.max(e.width, e.height), m = g * 0.18;
      for (let u = 0; u < l; u++) {
        const f = t[u] - p, d = i[u] - o, y = Math.sqrt(f * f + d * d) + 1e-4, v = -d / y, w = f / y, x = g * (0.32 + r[u] * 0.55);
        s[u] = v * x + (c() - 0.5) * m * 0.7, n[u] = w * x + (c() - 0.5) * m * 0.7;
      }
    }
  };
}
function Ht() {
  return {
    id: "Radial",
    label: "Radial",
    homes(e) {
      const t = e.count, i = e.width, s = e.height, n = i * 0.5, r = s * 0.5, a = Math.min(i, s) * 0.5, c = Math.max(8, Math.round(Math.sqrt(t))), l = Math.floor(t / c), p = t - l * c;
      let o = 0;
      for (let g = 0; g < c && o < t; g++) {
        const m = l + (g < p ? 1 : 0);
        for (let u = 0; u < m && o < t; u++) {
          const f = g / c * V, d = u / Math.max(1, m - 1) * a * 0.98;
          e.ix[o] = n + Math.cos(f) * d, e.iy[o] = r + Math.sin(f) * d, o++;
        }
      }
    },
    impulse(e) {
      const { x: t, y: i, vx: s, vy: n, ix: r, iy: a, phase: c, count: l } = e, p = _(e.scatterSeed || 12648430), o = l, g = Math.max(e.width, e.height), m = g * 0.18;
      for (let u = 0; u < o; u++) {
        let f = r[u] - t[u], d = a[u] - i[u], y = Math.sqrt(f * f + d * d);
        y < 1 && (f = Math.cos(c[u] * V), d = Math.sin(c[u] * V), y = 1);
        const v = f / y, w = d / y, x = g * (0.45 + c[u] * 0.55);
        s[u] = v * x + (p() - 0.5) * m * 0.6, n[u] = w * x + (p() - 0.5) * m * 0.6;
      }
    }
  };
}
function Xt() {
  return {
    id: "Swirl",
    label: "Swirl",
    homes(e) {
      const t = e.count, i = e.width, s = e.height, n = i * 0.5, r = s * 0.5, a = Math.min(i, s) * 0.5, c = 4, l = Math.ceil(t / c);
      for (let p = 0; p < c; p++)
        for (let o = 0; o < l; o++) {
          const g = p * l + o;
          if (g >= t) break;
          const m = o / Math.max(1, l - 1), u = p * (V / c) + m * Math.PI * 6, f = Math.pow(m, 0.85) * a * 1.08;
          e.ix[g] = n + Math.cos(u) * f, e.iy[g] = r + Math.sin(u) * f;
        }
    },
    impulse(e) {
      const { x: t, y: i, vx: s, vy: n, count: r } = e, a = _(e.scatterSeed || 12648430), c = r, l = e.centerX || e.width * 0.5, p = e.centerY || e.height * 0.5, o = Math.max(e.width, e.height), g = o * 0.2;
      for (let m = 0; m < c; m++) {
        const u = t[m] - l, f = i[m] - p, d = Math.sqrt(u * u + f * f) + 1e-4, y = -f / d, v = u / d, w = u / d, x = f / d, P = o * 0.32;
        s[m] = y * P + w * P * 0.55 + (a() - 0.5) * g * 0.6, n[m] = v * P + x * P * 0.55 + (a() - 0.5) * g * 0.6;
      }
    }
  };
}
function Gt() {
  return {
    id: "Shards",
    label: "Shards",
    homes(e) {
      const t = e.count, i = e.width, s = e.height, n = Math.max(4, i * 0.01), r = Math.max(4, s * 0.01), a = i - n * 2, c = s - r * 2, l = Math.max(1, Math.round(Math.sqrt(t * c / a))), p = Math.max(1, Math.ceil(t / l)), o = a / p, g = c / l, m = e.phase;
      for (let u = 0; u < t; u++) {
        const f = Math.floor(u / p), y = (u - f * p + 0.5) / p, v = (f + 0.5) / l, w = (m[u] - 0.5) * o * 0.6, x = (m[u * 31 % t] - 0.5) * g * 0.6;
        e.ix[u] = n + y * a + w, e.iy[u] = r + v * c + x;
      }
    },
    impulse(e) {
      const { vx: t, vy: i, phase: s, count: n } = e, r = _(e.scatterSeed || 12648430), a = n, c = Math.max(e.width, e.height), l = c * 0.22;
      for (let p = 0; p < a; p++) {
        const o = s[p] * V, g = c * 0.18;
        t[p] = Math.cos(o) * g + (r() - 0.5) * l, i[p] = Math.sin(o * 1.7) * g + (r() - 0.5) * l;
      }
    }
  };
}
const X = [
  zt(),
  Wt(),
  Yt(),
  Ht(),
  Xt(),
  Gt()
];
function Qt(e) {
  e.prototype.currentPatternMode = function() {
    const t = this.pattern;
    return t < 0 ? 0 : t >= X.length ? X.length - 1 : t;
  }, e.prototype.currentPatternName = function() {
    return X[this.currentPatternMode()].id;
  }, e.prototype.updateIdleTargets = function() {
    this.count !== 0 && X[this.currentPatternMode()].homes(this);
  }, e.prototype.applyImpulse = function() {
    this.scatterPulse = 1, X[this.currentPatternMode()].impulse(this);
    const t = this.pointerVx, i = this.pointerVy, s = Math.sqrt(t * t + i * i);
    if (s > 350) {
      const n = Math.min(s / 800, 3), { vx: r, vy: a, count: c } = this;
      for (let l = 0; l < c; l++)
        r[l] += t * n * 0.06, a[l] += i * n * 0.06;
    }
  };
}
const q = 3;
function $t(e) {
  e.prototype.currentMotionMode = function() {
    const t = Math.round(this.motion * (q - 1));
    return Math.max(0, Math.min(q - 1, t));
  };
}
class O {
  constructor(t, i = {}) {
    /* ------------------------------------------------------------- */
    /* Configuration & immutable state                                */
    /* ------------------------------------------------------------- */
    h(this, "options");
    h(this, "container");
    h(this, "background");
    h(this, "insets", { top: 60, right: 24, bottom: 96, left: 24 });
    /* ------------------------------------------------------------- */
    /* Renderer                                                       */
    /* ------------------------------------------------------------- */
    h(this, "stage");
    h(this, "renderer");
    /* ------------------------------------------------------------- */
    /* Layout                                                          */
    /* ------------------------------------------------------------- */
    h(this, "width", 0);
    h(this, "height", 0);
    h(this, "centerX", 0);
    h(this, "centerY", 0);
    /* ------------------------------------------------------------- */
    /* Particle memory (typed arrays)                                  */
    /* ------------------------------------------------------------- */
    h(this, "count", 0);
    h(this, "x", new Float32Array(0));
    h(this, "y", new Float32Array(0));
    h(this, "vx", new Float32Array(0));
    h(this, "vy", new Float32Array(0));
    h(this, "tx", new Float32Array(0));
    h(this, "ty", new Float32Array(0));
    h(this, "tu", new Float32Array(0));
    h(this, "tv", new Float32Array(0));
    h(this, "ix", new Float32Array(0));
    h(this, "iy", new Float32Array(0));
    h(this, "iu", new Float32Array(0));
    h(this, "iv", new Float32Array(0));
    h(this, "bucket", new Uint8Array(0));
    h(this, "colors", new Uint32Array(0));
    h(this, "phase", new Float32Array(0));
    h(this, "baseSizes", new Float32Array(0));
    h(this, "sizes", new Float32Array(0));
    /* ------------------------------------------------------------- */
    /* Image / samples                                                 */
    /* ------------------------------------------------------------- */
    h(this, "samples", null);
    h(this, "sampleOrder", null);
    h(this, "image", null);
    h(this, "imageToken", 0);
    /* ------------------------------------------------------------- */
    /* Tuning knobs                                                    */
    /* ------------------------------------------------------------- */
    h(this, "detail");
    h(this, "renderScale");
    h(this, "sizeScale");
    h(this, "spring");
    h(this, "damping");
    h(this, "drift");
    h(this, "pointerStrength");
    h(this, "pointerRadius");
    h(this, "pointerMode");
    h(this, "trail");
    h(this, "autoQuality");
    h(this, "autoCount");
    h(this, "maxDpr");
    /** 0..PATTERN_COUNT-1; selects which scatter shape `updateIdleTargets`
     *  and `applyImpulse` use. The slider in the dock exposes names. */
    h(this, "pattern", 0);
    /* ------------------------------------------------------------- */
    /* Interaction state                                               */
    /* ------------------------------------------------------------- */
    h(this, "held", !1);
    h(this, "latched", !1);
    h(this, "formWeight", 0);
    h(this, "scatterPulse", 0);
    h(this, "scatterSeed", 0);
    h(this, "scatterSwirl", 0);
    h(this, "scatterSpeedScale", 1);
    h(this, "formSeed", 0);
    h(this, "pointerActive", !1);
    h(this, "pointerX", 0);
    h(this, "pointerY", 0);
    h(this, "pointerVx", 0);
    h(this, "pointerVy", 0);
    h(this, "pointerLastX", 0);
    h(this, "pointerLastY", 0);
    h(this, "pointerLastT", 0);
    /** 0–1 slider position. Snapped to one of MOTION_COUNT discrete shapes. */
    h(this, "motion", 0);
    /* ------------------------------------------------------------- */
    /* Loop state                                                      */
    /* ------------------------------------------------------------- */
    h(this, "elapsed", 0);
    h(this, "accumulator", 0);
    h(this, "lastTime", 0);
    h(this, "lastQualityCheck", 0);
    h(this, "degradeSteps", 0);
    h(this, "fps", 60);
    h(this, "raf", 0);
    h(this, "running", !1);
    h(this, "visible", !0);
    h(this, "inView", !0);
    h(this, "destroyed", !1);
    h(this, "bound", !1);
    h(this, "observer");
    /* ------------------------------------------------------------- */
    /* Bound event handlers (used by interaction.ts)                  */
    /* The arrows reference methods that live on the prototype and    */
    /* are populated by the mixin imports at the top of this file.    */
    /* ------------------------------------------------------------- */
    h(this, "stageEvents", {
      down: (t) => this.onPointerDown(t),
      move: (t) => this.onPointerMove(t),
      up: (t) => this.onPointerUp(t),
      leave: () => this.onPointerLeave()
    });
    h(this, "windowEvents", {
      pointerUp: () => this.onWindowPointerUp(),
      visibility: () => this.onVisibilityChange()
    });
    this.options = i, this.container = bt(t), this.background = i.background ?? "#06080d", this.detail = A(i.detail ?? 640, 160, 1400), this.renderScale = i.renderScale ?? "auto", this.sizeScale = i.size ?? 1, this.spring = i.spring ?? 48, this.damping = i.damping ?? 13, this.drift = i.drift ?? 140, this.pointerMode = i.pointer?.mode ?? "attract", this.pointerStrength = i.pointer?.strength ?? i.pointer?.repel ?? 2200, this.pointerRadius = i.pointer?.radius ?? 160, this.trail = A(i.trail ?? 0.4, 0.04, 1), this.autoQuality = i.autoQuality ?? !0, this.autoCount = i.count === void 0 || i.count === "auto", this.maxDpr = i.maxDpr ?? 2;
    let s;
    if (typeof i.pattern == "string") {
      const a = J.indexOf(i.pattern);
      s = a >= 0 ? a : 0;
    } else typeof i.pattern == "number" ? s = Math.max(
      0,
      Math.min(lt - 1, Math.round(i.pattern))
    ) : s = 0;
    this.pattern = s;
    const n = Math.max(
      1,
      Math.min(
        q,
        Math.round((i.motion ?? 1) * (q - 1)) + 1
      )
    );
    this.motion = (n - 1) / (q - 1), this.width = this.container.clientWidth || window.innerWidth, this.height = this.container.clientHeight || window.innerHeight;
    const r = i.renderer === "webgl" && st() ? "webgl" : "canvas2d";
    this.stage = this.createCanvas(), this.renderer = this.createRenderer(r), this.renderer.setTrail(this.trail), this.allocate(this.resolveCount()), this.renderer.resize(this.width, this.height, this.dpr()), this.layoutTargets(), this.observer = new IntersectionObserver((a) => {
      this.inView = a[0]?.isIntersecting ?? !0, this.syncRunning();
    }), this.bindStage(), window.addEventListener("pointerup", this.windowEvents.pointerUp), document.addEventListener("visibilitychange", this.windowEvents.visibility), this.start();
  }
  /* ------------------------------------------------------------- */
  /* Public getters                                                  */
  /* ------------------------------------------------------------- */
  get canvas() {
    return this.stage;
  }
  get rendererKind() {
    return this.renderer.kind;
  }
  get particleCount() {
    return this.count;
  }
  get detailEdge() {
    return this.detail;
  }
  get isHeld() {
    return this.held;
  }
  get isLatched() {
    return this.latched;
  }
  get isReady() {
    return this.samples !== null;
  }
  getFps() {
    return this.fps;
  }
  getRenderScale() {
    return this.renderScale;
  }
  /* ------------------------------------------------------------- */
  /* Public API                                                      */
  /* ------------------------------------------------------------- */
  /** Swap renderers in place. Returns false when WebGL2 is unavailable. */
  setRenderer(t) {
    return this.destroyed ? !1 : t === this.renderer.kind ? !0 : t === "webgl" && !st() ? !1 : (this.unbindStage(), this.renderer.destroy(), this.stage.remove(), this.stage = this.createCanvas(), this.renderer = this.createRenderer(t), this.renderer.setTrail(this.trail), this.renderer.resize(this.width, this.height, this.dpr()), this.autoCount && this.allocate(this.resolveCount()), this.samples ? this.applySamples() : this.renderer.setParticles(new Uint32Array(0), [], new Uint8Array(0), 0), this.bindStage(), this.options.onRendererChange?.(t), !0);
  }
  async setImage(t) {
    const i = ++this.imageToken, s = await xt(t);
    if (i !== this.imageToken || this.destroyed) {
      s.dispose();
      return;
    }
    let n;
    try {
      n = at(s.source, s.width, s.height, this.detail);
    } catch (a) {
      throw s.dispose(), a;
    }
    if (i !== this.imageToken || this.destroyed) {
      s.dispose();
      return;
    }
    const r = this.image;
    this.image = s, r?.dispose(), this.samples = n, this.sampleOrder = null, this.applySamples(), this.options.onReady?.(this);
  }
  setCount(t) {
    const i = A(Math.round(t), 1500, 3e5);
    return this.autoCount = !1, i === this.count ? this.count : (this.allocate(i), this.samples && this.applySamples(), this.count);
  }
  /** Ask the engine to re-derive a particle budget from the canvas area. */
  setAutoCount() {
    this.autoCount = !0;
    const t = A(this.resolveCount(), 1500, 3e5);
    return t !== this.count && (this.allocate(t, !0), this.samples && this.applySamples()), this.count;
  }
  /** Re-sample the current image at a new maximum edge length. */
  setDetail(t) {
    if (this.detail = A(Math.round(t), 160, 1400), this.image) {
      const i = at(
        this.image.source,
        this.image.width,
        this.image.height,
        this.detail
      );
      this.samples = i, this.sampleOrder = null, this.applySamples();
    }
    return this.detail;
  }
  /** `auto` follows the device pixel ratio; a number is an explicit DPR. */
  setRenderScale(t) {
    this.renderScale = t === "auto" ? "auto" : A(t, 0.5, 3), this.renderer.resize(this.width, this.height, this.dpr());
  }
  setParticleSize(t) {
    this.sizeScale = A(t, 0.2, 4);
    for (let i = 0; i < this.count; i++)
      this.sizes[i] = this.baseSizes[i] * this.sizeScale;
  }
  setSpring(t) {
    this.spring = A(t, 0, 400);
  }
  setDamping(t) {
    this.damping = A(t, 0.2, 40);
  }
  setDrift(t) {
    this.drift = A(t, 0, 2e3);
  }
  setPointerMode(t) {
    this.pointerMode = t;
  }
  setPointerStrength(t) {
    this.pointerStrength = A(t, 0, 2e4);
  }
  /** Back-compat alias for `setPointerStrength`. */
  setRepel(t) {
    this.setPointerStrength(t);
  }
  setTrail(t) {
    this.trail = A(t, 0.04, 1), this.renderer.setTrail(this.trail);
  }
  setAutoQuality(t) {
    this.autoQuality = t, this.degradeSteps = 0;
  }
  /**
   * Switch between ordered scatter shapes. Accepts either a numeric
   * index (0..PATTERN_COUNT-1) or a pattern name (`"Free"`,
   * `"Concentric"`, …).
   */
  setPattern(t) {
    let i;
    if (typeof t == "string") {
      const s = J.indexOf(t);
      i = s >= 0 ? s : 0;
    } else
      i = Math.max(0, Math.min(lt - 1, Math.round(t)));
    return this.pattern = i, this.updateIdleTargets(), J[i];
  }
  /**
   * Pick the swarm behaviour on top of the pattern: attract / repel /
   * whirl / drift / vortex. The pointer is consulted only for attract
   * and repel; the others apply their own field.
   */
  setMotion(t) {
    const i = Math.max(1, Math.min(q, Math.round(t)));
    return this.motion = (i - 1) / (q - 1), i;
  }
  /**
   * Form the image. Every press uses a new random seed so the
   * particle↔sample pairing — and therefore the formation path — looks
   * different each time.
   */
  form() {
    this.latched = !0, this.samples && (this.formSeed = (this.formSeed * 2654435761 + Math.random() * 4294967295 | 0) >>> 0, this.applySamples(this.formSeed)), this.emitState();
  }
  /**
   * Scatter immediately, regardless of the current state. Every call uses
   * a fresh random seed, swirl angle, and speed scale so two consecutive
   * scatters never look the same.
   */
  scatter() {
    this.latched = !1, this.held = !1, this.scatterSeed = Math.random() * 4294967295 + this.scatterSeed * 2654435761 >>> 0, this.scatterSwirl = (Math.random() - 0.5) * 1.6, this.scatterSpeedScale = 0.4 + Math.random() * 0.7, this.applyImpulse(), this.emitState();
  }
  setHeld(t) {
    this.held !== t && (this.held = t, !t && !this.latched && this.formWeight > 0.12 && this.applyImpulse(), this.emitState());
  }
  setInsets(t, i, s, n) {
    this.insets.top = t, this.insets.right = i, this.insets.bottom = s, this.insets.left = n, this.layoutTargets();
  }
  resize(t, i) {
    const s = Math.max(1, t), n = Math.max(1, i);
    s === this.width && n === this.height || (this.width = s, this.height = n, this.renderer.resize(s, n, this.dpr()), this.layoutTargets(), this.updateIdleTargets());
  }
}
_t(O);
It(O);
Ut(O);
Vt(O);
Ot(O);
qt(O);
Qt(O);
$t(O);
export {
  Dt as Canvas2DRenderer,
  O as ParticleSwarm,
  wt as WebGLRenderer,
  at as sampleImage,
  st as supportsWebGL2
};
