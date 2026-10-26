const puppeteer = require("puppeteer-core");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: false,
    args: ["--no-sandbox", "--disable-background-timer-throttling", "--window-size=1440,960"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  await page.goto("http://localhost:5173/", { waitUntil: "domcontentloaded" });
  const out = await page.evaluate(() => {
    const W = 1440, H = 900, DPR = 2, N = 40000, BUCKETS = 28;
    const cv = document.createElement("canvas");
    cv.width = W * DPR; cv.height = H * DPR;
    const ctx = cv.getContext("2d");
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const xs = new Float32Array(N), ys = new Float32Array(N), ss = new Float32Array(N), bs = new Uint8Array(N);
    let seed = 7;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < N; i++) { xs[i] = rnd() * W; ys[i] = rnd() * H; ss[i] = 1.3 + rnd() * 1.7; bs[i] = (rnd() * BUCKETS) | 0; }

    const lists = Array.from({ length: BUCKETS }, () => []);
    for (let i = 0; i < N; i++) lists[bs[i]].push(i);
    const colors = Array.from({ length: BUCKETS }, (_, b) => `hsl(${b * 13},70%,60%)`);

    const sprites = colors.map((c, i) => {
      const s = document.createElement("canvas"); s.width = 32; s.height = 32;
      const g = s.getContext("2d"); g.fillStyle = c; g.beginPath(); g.arc(16, 16, 15, 0, Math.PI * 2); g.fill();
      return s;
    });
    const tiny = colors.map((c) => {
      const s = document.createElement("canvas"); s.width = 8; s.height = 8;
      const g = s.getContext("2d"); g.fillStyle = c; g.beginPath(); g.arc(4, 4, 3.5, 0, Math.PI * 2); g.fill();
      return s;
    });
    // exact-size sprites: 12 size levels, one per color? too many; use white tint via globalAlpha not color. Just benchmark scale-free on color 0.
    const exact = [];
    for (let z = 0; z < 12; z++) {
      const size = Math.max(2, Math.round(2 + z));
      const s = document.createElement("canvas"); s.width = size * DPR; s.height = size * DPR;
      const g = s.getContext("2d"); g.fillStyle = "#fff"; g.beginPath(); g.arc(size * DPR / 2, size * DPR / 2, size * DPR / 2, 0, Math.PI * 2); g.fill();
      exact.push(s);
    }

    const time = (label, fn) => {
      fn(); // warm
      const runs = [];
      for (let k = 0; k < 4; k++) {
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
        const t = performance.now(); fn(); runs.push(performance.now() - t);
      }
      runs.sort((a, b) => a - b);
      return { label, ms: +runs[1].toFixed(2) };
    };

    const res = [];
    res.push(time("rect-batched", () => {
      for (let b = 0; b < BUCKETS; b++) {
        ctx.beginPath();
        for (const i of lists[b]) { const s = ss[i]; ctx.rect(xs[i] - s / 2, ys[i] - s / 2, s, s); }
        ctx.fillStyle = colors[b]; ctx.fill();
      }
    }));
    res.push(time("arc-batched", () => {
      for (let b = 0; b < BUCKETS; b++) {
        ctx.beginPath();
        for (const i of lists[b]) { ctx.moveTo(xs[i] + ss[i] / 2, ys[i]); ctx.arc(xs[i], ys[i], ss[i] / 2, 0, Math.PI * 2); }
        ctx.fillStyle = colors[b]; ctx.fill();
      }
    }));
    res.push(time("sprite32-scaled", () => {
      for (let b = 0; b < BUCKETS; b++) for (const i of lists[b]) ctx.drawImage(sprites[b], xs[i] - ss[i] / 2, ys[i] - ss[i] / 2, ss[i], ss[i]);
    }));
    res.push(time("sprite8-scaled", () => {
      for (let b = 0; b < BUCKETS; b++) for (const i of lists[b]) ctx.drawImage(tiny[b], xs[i] - ss[i] / 2, ys[i] - ss[i] / 2, ss[i], ss[i]);
    }));
    res.push(time("sprite-white-exact", () => {
      for (let i = 0; i < N; i++) { const sp = exact[(ss[i] - 1.3) / 1.7 * 11 | 0]; ctx.drawImage(sp, Math.round(xs[i]), Math.round(ys[i]), sp.width / DPR, sp.height / DPR); }
    }));
    return res;
  });
  console.log(JSON.stringify(out));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
