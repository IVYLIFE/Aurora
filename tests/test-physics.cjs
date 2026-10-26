const puppeteer = require("puppeteer-core");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const stepEval = (steps) => `(() => { const s = window.__swarm; for (let k = 0; k < ${steps}; k++) s.update(1/60); s.elapsed += 0; return true; })()`;

async function stat(page, label) {
  return await page.evaluate((label) => {
    const s = window.__swarm;
    const n = s.count, W = s.width, H = s.height;
    const cells = new Float64Array(8 * 6);
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, nan = 0;
    for (let i = 0; i < n; i++) {
      if (!Number.isFinite(s.x[i]) || !Number.isFinite(s.y[i])) { nan++; continue; }
      const cx = Math.min(7, Math.max(0, Math.floor((s.x[i] / W) * 8)));
      const cy = Math.min(5, Math.max(0, Math.floor((s.y[i] / H) * 6)));
      cells[cy * 8 + cx]++;
      if (s.x[i] < minX) minX = s.x[i];
      if (s.x[i] > maxX) maxX = s.x[i];
      if (s.y[i] < minY) minY = s.y[i];
      if (s.y[i] > maxY) maxY = s.y[i];
    }
    const mean = n / cells.length;
    let variance = 0, empty = 0, low = 0;
    for (const c of cells) { variance += (c - mean) ** 2; if (c === 0) empty++; if (c < mean * 0.25) low++; }
    variance /= cells.length;
    return {
      label, count: n, fw: +s.formWeight.toFixed(3), nan,
      cv: +(Math.sqrt(variance) / mean).toFixed(3),
      empty, low,
      bounds: [minX, minY, maxX, maxY].map(v => Math.round(v)),
      size: [Math.round(W), Math.round(H)],
      cells: Array.from(cells).map(v => Math.round(v / mean * 100)),
    };
  }, label);
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: "new",
    args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
  await page.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });

  await page.evaluate(() => {
    const s = window.__swarm;
    s.pause();
    s.setRenderer("webgl");
    s.setAutoQuality(false);
    s.setCount(60000);
    s.scatter();
    for (let k = 0; k < 200; k++) s.update(1 / 60);
  });
  console.log(JSON.stringify(await stat(page, "idle-3.3s")));

  await page.evaluate(() => { const s = window.__swarm; s.form(); for (let k = 0; k < 120; k++) s.update(1/60); });
  console.log(JSON.stringify(await stat(page, "formed-2s")));

  await page.evaluate(() => { const s = window.__swarm; s.scatter(); });
  for (const steps of [30, 60, 90, 120, 180, 240]) {
    const prev = steps === 30 ? 0 : [30,60,90,120,180][[30,60,90,120,180,240].indexOf(steps) - 1];
    await page.evaluate((n) => { const s = window.__swarm; for (let k = 0; k < n; k++) s.update(1/60); }, steps - prev);
    console.log(JSON.stringify(await stat(page, "scatter+" + (steps/60).toFixed(1) + "s")));
  }

  // canvas renderer, same physics
  await page.evaluate(() => {
    const s = window.__swarm;
    s.setRenderer("canvas2d");
    s.setCount(100000);
    s.form();
    for (let k = 0; k < 120; k++) s.update(1/60);
  });
  console.log(JSON.stringify(await stat(page, "canvas-formed-100k")));
  await page.evaluate(() => { const s = window.__swarm; s.scatter(); for (let k = 0; k < 240; k++) s.update(1/60); });
  console.log(JSON.stringify(await stat(page, "canvas-scatter-4s-100k")));

  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
