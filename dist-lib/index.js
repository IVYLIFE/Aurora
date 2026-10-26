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
    const r = e.getShaderInfoLog(s) ?? "unknown error";
    throw e.deleteShader(s), new Error("WebGL shader failed to compile: " + r);
  }
  return s;
}
function it(e, t, i) {
  const s = et(e, e.VERTEX_SHADER, t), r = et(e, e.FRAGMENT_SHADER, i), n = e.createProgram();
  if (!n) throw new Error("Could not create a WebGL program.");
  if (e.attachShader(n, s), e.attachShader(n, r), e.linkProgram(n), e.deleteShader(s), e.deleteShader(r), !e.getProgramParameter(n, e.LINK_STATUS)) {
    const o = e.getProgramInfoLog(n) ?? "unknown error";
    throw e.deleteProgram(n), new Error("WebGL program failed to link: " + o);
  }
  return n;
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
    h(this, "cssWidth", 0);
    h(this, "cssHeight", 0);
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
    const r = s.createBuffer(), n = s.createBuffer(), o = s.createBuffer(), c = s.createVertexArray(), l = s.createVertexArray();
    if (!r || !n || !o || !c || !l)
      throw new Error("Could not allocate WebGL buffers.");
    this.posBuffer = r, this.colorBuffer = n, this.quadBuffer = o, this.pointVao = c, this.quadVao = l, s.bindVertexArray(this.pointVao), s.bindBuffer(s.ARRAY_BUFFER, this.posBuffer), s.enableVertexAttribArray(0), s.vertexAttribPointer(0, 2, s.FLOAT, !1, 12, 0), s.enableVertexAttribArray(1), s.vertexAttribPointer(1, 1, s.FLOAT, !1, 12, 8), s.bindBuffer(s.ARRAY_BUFFER, this.colorBuffer), s.enableVertexAttribArray(2), s.vertexAttribPointer(2, 3, s.UNSIGNED_BYTE, !0, 3, 0), s.bindVertexArray(this.quadVao), s.bindBuffer(s.ARRAY_BUFFER, this.quadBuffer), s.bufferData(
      s.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      s.STATIC_DRAW
    ), s.enableVertexAttribArray(0), s.vertexAttribPointer(0, 2, s.FLOAT, !1, 8, 0), s.bindVertexArray(null), s.disable(s.DEPTH_TEST), s.disable(s.CULL_FACE), s.enable(s.BLEND), s.blendFunc(s.SRC_ALPHA, s.ONE_MINUS_SRC_ALPHA);
  }
  resize(t, i, s) {
    if (t <= 0 || i <= 0) return;
    this.cssWidth = t, this.cssHeight = i, this.dpr = Math.max(0.5, Math.min(s, 3));
    const r = this.dpr;
    this.canvas.width = Math.max(1, Math.round(t * r)), this.canvas.height = Math.max(1, Math.round(i * r)), this.canvas.style.width = "100%", this.canvas.style.height = "100%", this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }
  setParticles(t, i, s, r) {
    const n = this.gl;
    this.count = r, this.posData.length < r * 3 && (this.posData = new Float32Array(r * 3)), this.colorData.length < r * 3 && (this.colorData = new Uint8Array(r * 3));
    const o = this.colorData;
    for (let c = 0; c < r; c++) {
      const l = t[c] ?? 16777215, d = c * 3;
      o[d] = l >> 16 & 255, o[d + 1] = l >> 8 & 255, o[d + 2] = l & 255;
    }
    n.bindBuffer(n.ARRAY_BUFFER, this.colorBuffer), n.bufferData(
      n.ARRAY_BUFFER,
      o.subarray(0, r * 3),
      n.STATIC_DRAW
    );
  }
  setTrail(t) {
    this.trail = Math.min(1, Math.max(0.04, t));
  }
  draw(t, i, s) {
    const r = this.gl, n = this.count, o = this.posData;
    for (let c = 0; c < n; c++) {
      const l = c * 3;
      o[l] = t[c], o[l + 1] = i[c], o[l + 2] = s[c];
    }
    r.bindFramebuffer(r.FRAMEBUFFER, null), r.viewport(0, 0, this.canvas.width, this.canvas.height), r.enable(r.BLEND), r.blendFunc(r.SRC_ALPHA, r.ONE_MINUS_SRC_ALPHA), r.useProgram(this.quadProgram), r.bindVertexArray(this.quadVao), r.uniform4f(
      this.uColor,
      this.bg[0],
      this.bg[1],
      this.bg[2],
      this.trail
    ), r.drawArrays(r.TRIANGLE_STRIP, 0, 4), n > 0 && (r.useProgram(this.pointProgram), r.uniform2f(this.uRes, this.cssWidth, this.cssHeight), r.uniform1f(this.uDpr, this.dpr), r.bindVertexArray(this.pointVao), r.bindBuffer(r.ARRAY_BUFFER, this.posBuffer), r.bufferData(
      r.ARRAY_BUFFER,
      o.subarray(0, n * 3),
      r.DYNAMIC_DRAW
    ), r.drawArrays(r.POINTS, 0, n));
  }
  destroy() {
    const t = this.gl;
    t.deleteBuffer(this.posBuffer), t.deleteBuffer(this.colorBuffer), t.deleteBuffer(this.quadBuffer), t.deleteVertexArray(this.pointVao), t.deleteVertexArray(this.quadVao), t.deleteProgram(this.pointProgram), t.deleteProgram(this.quadProgram), t.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
const A = (e, t, i) => e < t ? t : e > i ? i : e;
function X(e) {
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
  for (let n = 0; n < t; n++) i[e[n] & 65535]++;
  let s = 0;
  for (let n = 0; n < j; n++) {
    const o = i[n];
    i[n] = s, s += o;
  }
  i[j] = s;
  const r = new Uint32Array(t);
  for (let n = 0; n < t; n++)
    r[i[e[n] & 65535]++] = n;
  return r;
}
function vt(e) {
  return "#" + (e & 16777215).toString(16).padStart(6, "0");
}
function bt(e, t = 28) {
  const i = /* @__PURE__ */ new Map();
  for (let n = 0; n < e.length; n++) {
    const o = e[n], c = o >> 16 & 255, l = o >> 8 & 255, d = o & 255, a = (c * 5 >> 8) * 25 + (l * 5 >> 8) * 5 + (d * 5 >> 8), g = i.get(a);
    g ? (g.n++, g.r += c, g.g += l, g.b += d) : i.set(a, { n: 1, r: c, g: l, b: d });
  }
  const s = [...i.values()].sort((n, o) => o.n - n.n).slice(0, t).map((n) => {
    const o = Math.round(n.r / n.n), c = Math.round(n.g / n.n), l = Math.round(n.b / n.n);
    return o << 16 | c << 8 | l;
  });
  if (s.length === 0)
    return { colors: [16777215], sampleIndex: new Uint8Array(e.length) };
  const r = new Uint8Array(e.length);
  for (let n = 0; n < e.length; n++) {
    const o = e[n], c = o >> 16 & 255, l = o >> 8 & 255, d = o & 255;
    let a = 0, g = 1 / 0;
    for (let u = 0; u < s.length; u++) {
      const f = s[u], m = c - (f >> 16 & 255), p = l - (f >> 8 & 255), y = d - (f & 255), b = m * m + p * p + y * y;
      b < g && (g = b, a = u);
    }
    r[n] = a;
  }
  return { colors: s, sampleIndex: r };
}
function at(e, t, i, s = 640) {
  if (!t || !i) throw new Error("That image has no pixels.");
  const r = Math.max(80, Math.min(1400, Math.round(s))), n = Math.min(1, r / Math.max(t, i)), o = Math.max(1, Math.round(t * n)), c = Math.max(1, Math.round(i * n)), l = document.createElement("canvas");
  l.width = o, l.height = c;
  const d = l.getContext("2d", { willReadFrequently: !0 });
  if (!d) throw new Error("Canvas 2D is not available in this browser.");
  d.drawImage(e, 0, 0, o, c);
  let a;
  try {
    a = d.getImageData(0, 0, o, c).data;
  } catch {
    throw new Error("That image is not readable here (CORS). Try uploading a file instead.");
  }
  const g = [0, o - 1, (c - 1) * o, c * o - 1];
  let u = 0, f = 0, m = 0, p = !0;
  for (const M of g) {
    const x = M * 4;
    if (a[x + 3] < 200) {
      p = !1;
      break;
    }
    u += a[x], f += a[x + 1], m += a[x + 2];
  }
  if (p) {
    u /= 4, f /= 4, m /= 4;
    for (const M of g) {
      const x = M * 4;
      if (Math.abs(a[x] - u) > 22 || Math.abs(a[x + 1] - f) > 22 || Math.abs(a[x + 2] - m) > 22) {
        p = !1;
        break;
      }
    }
  }
  const y = p ? 26 : 0, b = y * y;
  let w = 0;
  for (let M = 0; M < a.length; M += 4)
    if (!(a[M + 3] < 32) && !(a[M] + a[M + 1] + a[M + 2] < 8)) {
      if (p) {
        const x = a[M] - u, P = a[M + 1] - f, F = a[M + 2] - m;
        if (x * x + P * P + F * F < b) continue;
      }
      w++;
    }
  if (w === 0) throw new Error("No visible pixels found in that image.");
  const S = new Float32Array(w), k = new Float32Array(w), L = new Uint32Array(w);
  let C = 0;
  for (let M = 0; M < c; M++)
    for (let x = 0; x < o; x++) {
      const P = (M * o + x) * 4;
      if (a[P + 3] < 32) continue;
      const F = a[P], _ = a[P + 1], N = a[P + 2];
      if (!(F + _ + N < 8)) {
        if (p) {
          const q = F - u, G = _ - f, Q = N - m;
          if (q * q + G * G + Q * Q < b) continue;
        }
        S[C] = (x + 0.5) / o, k[C] = (M + 0.5) / c, L[C] = F << 16 | _ << 8 | N, C++;
      }
    }
  return { width: o, height: c, u: S, v: k, color: L, count: C };
}
async function Mt(e) {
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
function xt(e) {
  return e instanceof HTMLCanvasElement ? (getComputedStyle(e).position === "static" && (e.style.position = "relative"), e.parentElement ?? e) : (getComputedStyle(e).position === "static" && (e.style.position = "relative"), e);
}
const K = 1 / 60, ht = 3, $ = 1500, ct = 3e5, At = 0.7548776662466927, St = 0.5698402909980532, Pt = 2.6, Et = 20, Rt = 4, Ct = 2200 * 2200, kt = 2200, Ft = 9, Lt = 8.5, Tt = 5e-4;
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
    const s = A(Math.round(t), $, ct), r = this.count, n = {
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
    const o = X(1367130551 ^ s), c = Math.min(r, s), l = this.renderer.kind === "webgl", d = l ? 1.4 : 1.25;
    for (let a = 0; a < s; a++) {
      const g = (a * At + 0.31) % 1, u = (a * St + 0.57) % 1;
      this.iu[a] = g, this.iv[a] = u, a < c && r > 0 ? (this.x[a] = n.x[a], this.y[a] = n.y[a], this.vx[a] = n.vx[a], this.vy[a] = n.vy[a], this.tu[a] = n.tu[a], this.tv[a] = n.tv[a], this.bucket[a] = n.bucket[a], this.colors[a] = n.colors[a], this.phase[a] = n.phase[a], this.baseSizes[a] = n.baseSizes[a], this.ix[a] = n.iu[a] * this.width, this.iy[a] = n.iv[a] * this.height, this.iu[a] = n.iu[a], this.iv[a] = n.iv[a]) : (this.x[a] = g * this.width, this.y[a] = u * this.height, this.vx[a] = (o() - 0.5) * 20, this.vy[a] = (o() - 0.5) * 20, this.phase[a] = o(), this.baseSizes[a] = d + o() * (l ? 1.5 : 1.75), this.ix[a] = this.x[a], this.iy[a] = this.y[a]), this.tx[a] = this.x[a], this.ty[a] = this.y[a], this.sizes[a] = this.baseSizes[a] * this.sizeScale;
    }
    this.count = s, this.autoCount = i, this.updateIdleTargets();
  };
}
function It(e) {
  e.prototype.applySamples = function(t = 0) {
    const i = this.samples;
    if (!i || this.count === 0) return;
    const s = this.count, r = i.count;
    let n = null, o = [];
    if (this.renderer.kind === "canvas2d" && (n = bt(i.color, 28), o = n.colors.map(vt)), !this.sampleOrder || this.sampleOrder.length !== r) {
      const p = new Uint32Array(r);
      for (let y = 0; y < r; y++) p[y] = rt(i.u[y], i.v[y]);
      this.sampleOrder = ot(p, r);
    }
    let c = this.sampleOrder;
    if (t) {
      const p = Uint32Array.from(this.sampleOrder), y = X(t);
      for (let b = p.length - 1; b > 0; b--) {
        const w = y() * (b + 1) | 0, S = p[b];
        p[b] = p[w], p[w] = S;
      }
      c = p;
    }
    const l = new Uint32Array(s);
    for (let p = 0; p < s; p++)
      l[p] = rt(
        A(this.x[p] / this.width, 0, 1),
        A(this.y[p] / this.height, 0, 1)
      );
    const d = ot(l, s), a = X(10855845 ^ s), g = s >= r, u = (g ? 0.7 : 0.35) / i.width, f = (g ? 0.7 : 0.35) / i.height, m = r / s;
    for (let p = 0; p < s; p++) {
      const y = d[p], b = g ? Math.min(r - 1, Math.floor(p * r / s)) : Math.min(r - 1, Math.floor((p + a()) * m)), w = c[b];
      this.tu[y] = i.u[w] + (a() - 0.5) * u, this.tv[y] = i.v[w] + (a() - 0.5) * f, this.colors[y] = i.color[w], n && (this.bucket[y] = n.sampleIndex[w]);
    }
    this.layoutTargets(), this.renderer.setParticles(this.colors, o, this.bucket, s);
  }, e.prototype.layoutTargets = function() {
    const t = this.samples;
    if (!t) {
      this.tx.set(this.x), this.ty.set(this.y);
      return;
    }
    const i = Math.max(1, this.width - this.insets.left - this.insets.right), s = Math.max(1, this.height - this.insets.top - this.insets.bottom), r = Math.min(i / t.width, s / t.height), n = t.width * r, o = t.height * r, c = this.insets.left + (i - n) / 2, l = this.insets.top + (s - o) / 2;
    this.centerX = c + n / 2, this.centerY = l + o / 2;
    for (let d = 0; d < this.count; d++)
      this.tx[d] = c + this.tu[d] * n, this.ty[d] = l + this.tv[d] * o;
  }, e.prototype.updateIdleTargets = function() {
    const t = Math.max(8, this.width * 0.02), i = Math.max(8, this.height * 0.02), s = this.width - t * 2, r = this.height - i * 2;
    for (let n = 0; n < this.count; n++)
      this.ix[n] = t + this.iu[n] * s, this.iy[n] = i + this.iv[n] * r;
  };
}
function Ut(e) {
  e.prototype.update = function(t) {
    this.elapsed += t;
    const i = this.held || this.latched ? 1 : 0, s = i > this.formWeight ? Ft : Lt;
    this.formWeight += (i - this.formWeight) * (1 - Math.exp(-s * t)), Math.abs(i - this.formWeight) < Tt && (this.formWeight = i), this.scatterPulse *= Math.exp(-2.6 * t), this.scatterPulse < 2e-3 && (this.scatterPulse = 0);
    const { x: r, y: n, vx: o, vy: c, tx: l, ty: d, ix: a, iy: g, phase: u } = this, f = this.count, m = this.formWeight, p = 1 - m, y = this.spring, b = this.scatterPulse * p, w = this.damping * (0.14 + 0.86 * m) + Rt * b, S = Math.exp(-w * t), k = this.drift * p, L = (Pt + Et * b) * p, C = this.elapsed, M = this.width, x = this.height, P = this.currentMotionMode(), F = this.pointerActive && this.pointerStrength > 0 && !this.held && p > 0.01, _ = this.pointerX, N = this.pointerY, q = this.pointerRadius, G = q * q, Q = this.pointerStrength * p * p;
    for (let v = 0; v < f; v++) {
      let I = (l[v] - r[v]) * y * m, U = (d[v] - n[v]) * y * m;
      if (p > 1e-3) {
        const E = L * (0.5 + u[v] * 1.1);
        if (I += (a[v] - r[v]) * E, U += (g[v] - n[v]) * E, k > 1e-3) {
          const T = u[v] * Math.PI * 2, Y = k * (0.55 + u[v] * 0.9), R = 0.55 + u[v] * 0.55;
          I += Math.cos(C * R + T) * Y, U += Math.sin(C * (R * 0.78) + T * 1.7) * Y;
        }
        r[v] < 18 ? I += (18 - r[v]) * 6 * p : r[v] > M - 18 && (I -= (r[v] - (M - 18)) * 6 * p), n[v] < 18 ? U += (18 - n[v]) * 6 * p : n[v] > x - 18 && (U -= (n[v] - (x - 18)) * 6 * p);
      }
      if (F) {
        const E = _ - r[v], T = N - n[v], Y = E * E + T * T;
        if (Y < G) {
          const R = Math.sqrt(Y) + 1e-4, tt = 1 - R / q, B = tt * tt * Q;
          P === 0 ? (I += E / R * B, U += T / R * B) : P === 1 ? (I -= E / R * B, U -= T / R * B) : P === 2 && (I += -T / R * B + E / R * B * 0.25, U += E / R * B + T / R * B * 0.25);
        }
      }
      let W = (o[v] + I * t) * S, z = (c[v] + U * t) * S;
      const Z = W * W + z * z;
      if (Z > Ct) {
        const E = kt / Math.sqrt(Z);
        W *= E, z *= E;
      }
      o[v] = W, c[v] = z, r[v] += W * t, n[v] += z * t;
    }
  }, e.prototype.applyImpulse = function() {
    const { x: t, y: i, vx: s, vy: r, ix: n, iy: o, phase: c } = this, l = this.count, d = this.centerX || this.width * 0.5, a = this.centerY || this.height * 0.5, g = Math.max(this.width, this.height);
    this.scatterPulse = 1;
    const u = X(this.scatterSeed || 12648430), f = this.scatterSwirl, m = this.scatterSpeedScale, p = g * 0.18, y = this.pointerVx * 0.7, b = this.pointerVy * 0.7;
    this.pointerVx = 0, this.pointerVy = 0;
    for (let w = 0; w < l; w++) {
      let S = (n[w] - t[w]) * 0.8 + (t[w] - d) * 0.55, k = (o[w] - i[w]) * 0.8 + (i[w] - a) * 0.55, L = Math.sqrt(S * S + k * k);
      if (L < 1) {
        const _ = u() * Math.PI * 2;
        S = Math.cos(_), k = Math.sin(_), L = 1;
      }
      const C = S / L, M = k / L, x = g * (0.5 + c[w] * 0.7) * m, P = (c[w] - 0.5) * 0.8 + f * c[w], F = (u() - 0.5) * p;
      s[w] = C * x - M * x * P + F + y, r[w] = M * x + C * x * P + (u() - 0.5) * p + b;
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
    const r = Math.max(0.5, Math.min(s, 3));
    this.canvas.width = Math.max(1, Math.round(t * r)), this.canvas.height = Math.max(1, Math.round(i * r)), this.ctx.setTransform(r, 0, 0, r, 0, 0), this.fillFull();
  }
  setParticles(t, i, s, r) {
    this.palette = i;
    const n = i.map(() => []);
    for (let o = 0; o < r; o++) {
      const c = s[o];
      c < n.length && n[c].push(o);
    }
    this.buckets = n.map((o) => Uint32Array.from(o));
  }
  setTrail(t) {
    this.trail = Math.min(1, Math.max(0.06, t));
  }
  draw(t, i, s) {
    const r = this.ctx;
    r.globalCompositeOperation = "source-over", this.trail >= 1 ? r.fillStyle = `rgb(${this.bg.r},${this.bg.g},${this.bg.b})` : r.fillStyle = `rgba(${this.bg.r},${this.bg.g},${this.bg.b},${this.trail})`, r.fillRect(0, 0, this.width, this.height);
    for (let n = 0; n < this.buckets.length; n++) {
      const o = this.buckets[n];
      if (o.length !== 0) {
        r.beginPath();
        for (let c = 0; c < o.length; c++) {
          const l = o[c], d = Math.max(0.32, s[l] * 0.5);
          r.moveTo(t[l] + d, i[l]), r.arc(t[l], i[l], d, 0, Math.PI * 2);
        }
        r.globalAlpha = 1, r.fillStyle = this.palette[n], r.fill();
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
    this.raf = requestAnimationFrame((n) => this.tick(n)), this.lastTime === 0 && (this.lastTime = t);
    let i = (t - this.lastTime) / 1e3;
    if (this.lastTime = t, i > 0.1 && (i = 0.1), i <= 0) return;
    if (i < 0.2) {
      const n = 1 / i;
      this.fps += (n - this.fps) * 0.08;
    }
    this.accumulator += i;
    let s = 0;
    for (; this.accumulator >= K && s < ht; )
      this.update(K), this.accumulator -= K, s++;
    s === ht && (this.accumulator = 0), this.renderer.draw(this.x, this.y, this.sizes);
    const r = this.renderer.kind === "webgl" ? 24e3 : $;
    this.autoQuality && this.samples && !this.held && !this.latched && this.formWeight < 0.25 && t - this.lastQualityCheck > 1e3 && this.fps < 90 && this.degradeSteps < 4 && this.count > r && (this.lastQualityCheck = t, this.degradeSteps++, this.setCount(
      Math.max(r, Math.round(this.count * 0.66 / 500) * 500)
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
    const i = this.stage.getBoundingClientRect(), s = t.clientX - i.left, r = t.clientY - i.top, n = performance.now(), o = (n - this.pointerLastT) / 1e3;
    if (o > 0 && o < 0.5) {
      const c = (s - this.pointerLastX) / o, l = (r - this.pointerLastY) / o, d = Math.max(-2500, Math.min(2500, c)), a = Math.max(-2500, Math.min(2500, l));
      this.pointerVx = this.pointerVx * 0.6 + d * 0.4, this.pointerVy = this.pointerVy * 0.6 + a * 0.4;
    }
    this.pointerX = s, this.pointerY = r, this.pointerLastX = s, this.pointerLastY = r, this.pointerLastT = n;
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
const Nt = Math.PI * (3 - Math.sqrt(5)), D = Math.PI * 2;
function Wt(e) {
  const t = Math.hypot(e.width, e.height);
  return {
    random: X(e.scatterSeed || 12648430),
    reach: t,
    kick: t * 0.18
  };
}
const lt = 6, J = [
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
      for (let t = 0; t < e.count; t++)
        e.ix[t] = Math.random() * e.width, e.iy[t] = Math.random() * e.height;
    },
    impulse(e, t) {
      const { x: i, y: s, vx: r, vy: n, count: o } = e, { reach: c, random: l } = t;
      for (let d = 0; d < o; d++) {
        const a = l() * D, g = c * (0.6 + l() * 0.9);
        r[d] = Math.cos(a) * g + (l() - 0.5) * c * 0.4, n[d] = Math.sin(a) * g + (l() - 0.5) * c * 0.4;
        const u = i[d] - (e.centerX || e.width * 0.5), f = s[d] - (e.centerY || e.height * 0.5), m = Math.hypot(u, f) + 1e-4;
        r[d] += u / m * c * 0.05, n[d] += f / m * c * 0.05;
      }
    }
  };
}
function Yt() {
  return {
    id: "Concentric",
    label: "Concentric",
    homes(e) {
      const t = e.count, i = e.width, s = e.height, r = i * 0.5, n = s * 0.5, o = Math.min(i, s) * 0.5, c = Math.max(6, Math.round(Math.sqrt(t) * 1.1)), l = [];
      let d = 0;
      for (let f = 0; f < c; f++) {
        const m = 0.7 + 0.6 * (f / (c - 1) || 0), p = Math.round(
          (f + 1) * t / (c * ((c + 1) / 2)) * m
        );
        l.push(p), d += p;
      }
      let a = t - d, g = 0;
      for (; a > 0; )
        l[g] += 1, g = (g + 1) % c, a--;
      let u = 0;
      for (let f = 0; f < c && u < t; f++) {
        const m = Math.min(l[f], t - u), p = Math.sqrt((f + 0.5) / c) * o;
        for (let y = 0; y < m; y++) {
          const b = y / Math.max(1, m) * D + f * 0.27;
          e.ix[u] = r + Math.cos(b) * p, e.iy[u] = n + Math.sin(b) * p, u++;
        }
      }
      for (; u < t; u++) {
        const f = u / t * D;
        e.ix[u] = r + Math.cos(f) * o, e.iy[u] = n + Math.sin(f) * o;
      }
    },
    impulse(e, t) {
      const { x: i, y: s, vx: r, vy: n, phase: o, count: c } = e, { random: l, reach: d } = t, a = e.centerX || e.width * 0.5, g = e.centerY || e.height * 0.5;
      for (let u = 0; u < c; u++) {
        const f = i[u] - a, m = s[u] - g, p = Math.sqrt(f * f + m * m) + 1e-4, y = d * 0.18 + p * 2.4 * (0.6 + o[u] * 0.6);
        r[u] = -m / p * y + (l() - 0.5) * t.kick, n[u] = f / p * y + (l() - 0.5) * t.kick;
      }
    }
  };
}
function Ht() {
  return {
    id: "Spiral",
    label: "Spiral",
    homes(e) {
      const t = e.count, i = e.width * 0.5, s = e.height * 0.5, r = Math.min(e.width, e.height) * 0.48, n = Math.sqrt(t);
      for (let o = 0; o < t; o++) {
        const c = o * Nt, l = Math.sqrt(o + 0.5) / n * r;
        e.ix[o] = i + Math.cos(c) * l, e.iy[o] = s + Math.sin(c) * l;
      }
    },
    impulse(e, t) {
      const { x: i, y: s, vx: r, vy: n, phase: o, count: c } = e, { random: l, reach: d } = t, a = e.centerX || e.width * 0.5, g = e.centerY || e.height * 0.5;
      for (let u = 0; u < c; u++) {
        const f = i[u] - a, m = s[u] - g, p = Math.sqrt(f * f + m * m) + 1e-4, y = d * (0.32 + o[u] * 0.55);
        r[u] = -m / p * y + (l() - 0.5) * t.kick * 0.7, n[u] = f / p * y + (l() - 0.5) * t.kick * 0.7;
      }
    }
  };
}
function Xt() {
  return {
    id: "Radial",
    label: "Radial",
    homes(e) {
      const t = e.count, i = e.width * 0.5, s = e.height * 0.5, r = Math.min(e.width, e.height) * 0.5, n = Math.max(8, Math.round(Math.sqrt(t))), o = Math.floor(t / n), c = t - o * n;
      let l = 0;
      for (let d = 0; d < n && l < t; d++) {
        const a = o + (d < c ? 1 : 0);
        for (let g = 0; g < a && l < t; g++) {
          const u = d / n * D, f = g / Math.max(1, a - 1) * r * 0.98;
          e.ix[l] = i + Math.cos(u) * f, e.iy[l] = s + Math.sin(u) * f, l++;
        }
      }
    },
    impulse(e, t) {
      const { x: i, y: s, vx: r, vy: n, ix: o, iy: c, phase: l, count: d } = e, { random: a, reach: g } = t;
      for (let u = 0; u < d; u++) {
        let f = o[u] - i[u], m = c[u] - s[u], p = Math.sqrt(f * f + m * m);
        p < 1 && (f = Math.cos(l[u] * D), m = Math.sin(l[u] * D), p = 1);
        const y = f / p, b = m / p, w = g * (0.45 + l[u] * 0.55);
        r[u] = y * w + (a() - 0.5) * t.kick * 0.6, n[u] = b * w + (a() - 0.5) * t.kick * 0.6;
      }
    }
  };
}
function Gt() {
  return {
    id: "Swirl",
    label: "Swirl",
    homes(e) {
      const t = e.count, i = e.width * 0.5, s = e.height * 0.5, r = Math.min(e.width, e.height) * 0.5, n = 4, o = Math.ceil(t / n);
      for (let c = 0; c < n; c++)
        for (let l = 0; l < o; l++) {
          const d = c * o + l;
          if (d >= t) break;
          const a = l / Math.max(1, o - 1), g = c * (D / n) + a * Math.PI * 6, u = Math.pow(a, 0.85) * r * 1.08;
          e.ix[d] = i + Math.cos(g) * u, e.iy[d] = s + Math.sin(g) * u;
        }
    },
    impulse(e, t) {
      const { x: i, y: s, vx: r, vy: n, count: o } = e, { reach: c, random: l } = t, d = e.centerX || e.width * 0.5, a = e.centerY || e.height * 0.5;
      for (let g = 0; g < o; g++) {
        const u = i[g] - d, f = s[g] - a, m = Math.sqrt(u * u + f * f) + 1e-4, p = -f / m, y = u / m, b = u / m, w = f / m, S = c * 0.32;
        r[g] = p * S + b * S * 0.55 + (l() - 0.5) * t.kick * 0.6, n[g] = y * S + w * S * 0.55 + (l() - 0.5) * t.kick * 0.6;
      }
    }
  };
}
function Qt() {
  return {
    id: "Shards",
    label: "Shards",
    homes(e) {
      const t = e.count, i = e.width, s = e.height, r = Math.max(4, i * 0.01), n = Math.max(4, s * 0.01), o = i - r * 2, c = s - n * 2, l = Math.max(1, Math.round(Math.sqrt(t * c / o))), d = Math.max(1, Math.ceil(t / l)), a = o / d, g = c / l, u = e.phase;
      for (let f = 0; f < t; f++) {
        const m = Math.floor(f / d), y = (f - m * d + 0.5) / d, b = (m + 0.5) / l, w = (u[f] - 0.5) * a * 0.6, S = (u[f * 31 % t] - 0.5) * g * 0.6;
        e.ix[f] = r + y * o + w, e.iy[f] = n + b * c + S;
      }
    },
    impulse(e, t) {
      const { vx: i, vy: s, phase: r, count: n } = e, { random: o, reach: c } = t;
      for (let l = 0; l < n; l++) {
        const d = r[l] * D, a = c * 0.18;
        i[l] = Math.cos(d) * a + (o() - 0.5) * t.kick, s[l] = Math.sin(d * 1.7) * a + (o() - 0.5) * t.kick;
      }
    }
  };
}
const H = [
  zt(),
  Yt(),
  Ht(),
  Xt(),
  Gt(),
  Qt()
];
function $t(e) {
  const t = e.pointerVx, i = e.pointerVy, s = Math.sqrt(t * t + i * i);
  if (s <= 350) return;
  const r = Math.min(s / 800, 3), { vx: n, vy: o, count: c } = e;
  for (let l = 0; l < c; l++)
    n[l] += t * r * 0.06, o[l] += i * r * 0.06;
}
function jt(e) {
  e.prototype.currentPatternMode = function() {
    const t = this.pattern;
    return t < 0 ? 0 : t >= H.length ? H.length - 1 : t;
  }, e.prototype.currentPatternName = function() {
    return H[this.currentPatternMode()].id;
  }, e.prototype.updateIdleTargets = function() {
    this.count !== 0 && H[this.currentPatternMode()].homes(this);
  }, e.prototype.applyImpulse = function() {
    this.scatterPulse = 1, H[this.currentPatternMode()].impulse(this, Wt(this)), $t(this);
  };
}
const O = 3;
function Kt(e) {
  e.prototype.currentMotionMode = function() {
    const t = Math.round(this.motion * (O - 1));
    return Math.max(0, Math.min(O - 1, t));
  };
}
class V {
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
    this.options = i, this.container = xt(t), this.background = i.background ?? "#06080d", this.detail = A(i.detail ?? 640, 160, 1400), this.renderScale = i.renderScale ?? "auto", this.sizeScale = i.size ?? 1, this.spring = i.spring ?? 48, this.damping = i.damping ?? 13, this.drift = i.drift ?? 140, this.pointerMode = i.pointer?.mode ?? "attract", this.pointerStrength = i.pointer?.strength ?? i.pointer?.repel ?? 2200, this.pointerRadius = i.pointer?.radius ?? 160, this.trail = A(i.trail ?? 0.4, 0.04, 1), this.autoQuality = i.autoQuality ?? !0, this.autoCount = i.count === void 0 || i.count === "auto", this.maxDpr = i.maxDpr ?? 2;
    let s;
    if (typeof i.pattern == "string") {
      const o = J.indexOf(i.pattern);
      s = o >= 0 ? o : 0;
    } else typeof i.pattern == "number" ? s = Math.max(
      0,
      Math.min(lt - 1, Math.round(i.pattern))
    ) : s = 0;
    this.pattern = s;
    const r = Math.max(
      1,
      Math.min(
        O,
        Math.round((i.motion ?? 1) * (O - 1)) + 1
      )
    );
    this.motion = (r - 1) / (O - 1), this.width = this.container.clientWidth || window.innerWidth, this.height = this.container.clientHeight || window.innerHeight;
    const n = i.renderer === "webgl" && st() ? "webgl" : "canvas2d";
    this.stage = this.createCanvas(), this.renderer = this.createRenderer(n), this.renderer.setTrail(this.trail), this.allocate(this.resolveCount()), this.renderer.resize(this.width, this.height, this.dpr()), this.layoutTargets(), this.observer = new IntersectionObserver((o) => {
      this.inView = o[0]?.isIntersecting ?? !0, this.syncRunning();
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
    const i = ++this.imageToken, s = await Mt(t);
    if (i !== this.imageToken || this.destroyed) {
      s.dispose();
      return;
    }
    let r;
    try {
      r = at(s.source, s.width, s.height, this.detail);
    } catch (o) {
      throw s.dispose(), o;
    }
    if (i !== this.imageToken || this.destroyed) {
      s.dispose();
      return;
    }
    const n = this.image;
    this.image = s, n?.dispose(), this.samples = r, this.sampleOrder = null, this.applySamples(), this.options.onReady?.(this);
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
    const i = Math.max(1, Math.min(O, Math.round(t)));
    return this.motion = (i - 1) / (O - 1), i;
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
  setInsets(t, i, s, r) {
    this.insets.top = t, this.insets.right = i, this.insets.bottom = s, this.insets.left = r, this.layoutTargets();
  }
  resize(t, i) {
    const s = Math.max(1, t), r = Math.max(1, i);
    s === this.width && r === this.height || (this.width = s, this.height = r, this.renderer.resize(s, r, this.dpr()), this.layoutTargets(), this.updateIdleTargets());
  }
}
_t(V);
It(V);
Ut(V);
Vt(V);
Ot(V);
qt(V);
jt(V);
Kt(V);
export {
  Dt as Canvas2DRenderer,
  V as ParticleSwarm,
  wt as WebGLRenderer,
  at as sampleImage,
  st as supportsWebGL2
};
