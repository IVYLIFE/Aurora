const puppeteer = require("puppeteer-core");

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

async function metrics(page, label) {
  return await page.evaluate((label) => {
    const s = window.__swarm;
    const n = s.count;
    const cells = new Float64Array(6 * 4);
    const W = s.width, H = s.height;
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (let i = 0; i < n; i++) {
      const cx = Math.min(5, Math.max(0, Math.floor((s.x[i] / W) * 6)));
      const cy = Math.min(3, Math.max(0, Math.floor((s.y[i] / H) * 4)));
      cells[cy * 6 + cx]++;
      if (s.x[i] < minX) minX = s.x[i];
      if (s.x[i] > maxX) maxX = s.x[i];
      if (s.y[i] < minY) minY = s.y[i];
      if (s.y[i] > maxY) maxY = s.y[i];
    }
    const mean = n / cells.length;
    let variance = 0;
    for (const c of cells) variance += (c - mean) ** 2;
    variance /= cells.length;
    return {
      label,
      count: n,
      formWeight: +s.formWeight.toFixed(3),
      fps: +s.fps.toFixed(1),
      renderer: s.renderer.kind,
      cv: +(Math.sqrt(variance) / mean).toFixed(3),
      bounds: [minX, minY, maxX, maxY].map((v) => Math.round(v)),
      cells: Array.from(cells).map((v) => Math.round(v / mean * 100)),
    };
  }, label);
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: "new",
    args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  const logs = [];
  page.on("console", (m) => logs.push(m.type() + ": " + m.text()));
  page.on("pageerror", (e) => logs.push("pageerror: " + e.message));
  await page.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
  await page.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });
  await new Promise((r) => setTimeout(r, 2500));

  console.log(JSON.stringify(await metrics(page, "webgl-idle")));

  console.log("switching to canvas2d");
  console.log(await page.evaluate(() => window.__swarm.setRenderer("canvas2d")));
  console.log(await page.evaluate(() => window.__swarm.setCount(100000)));
  await new Promise((r) => setTimeout(r, 2000));
  console.log(JSON.stringify(await metrics(page, "canvas-100k")));

  // Form, then scatter, and watch how the field spreads.
  await page.evaluate(() => window.__swarm.form());
  await new Promise((r) => setTimeout(r, 1500));
  console.log(JSON.stringify(await metrics(page, "canvas-formed")));
  await page.evaluate(() => window.__swarm.scatter());
  for (const t of [300, 700, 1500, 3000]) {
    await new Promise((r) => setTimeout(r, t === 300 ? 300 : t - (t === 700 ? 300 : t === 1500 ? 700 : 1500)));
    console.log(JSON.stringify(await metrics(page, "scatter-" + t + "ms")));
  }

  // Back to WebGL, form + scatter.
  console.log(await page.evaluate(() => window.__swarm.setRenderer("webgl")));
  await page.evaluate(() => window.__swarm.setAutoCount());
  await new Promise((r) => setTimeout(r, 1500));
  console.log(JSON.stringify(await metrics(page, "webgl-auto")));
  await page.evaluate(() => window.__swarm.form());
  await new Promise((r) => setTimeout(r, 1500));
  console.log(JSON.stringify(await metrics(page, "webgl-formed")));
  await page.evaluate(() => window.__swarm.scatter());
  await new Promise((r) => setTimeout(r, 2000));
  console.log(JSON.stringify(await metrics(page, "webgl-scatter-2s")));

  // Canvas screenshot with big dots to check roundness.
  await page.evaluate(() => {
    window.__swarm.setRenderer("canvas2d");
    window.__swarm.setCount(8000);
    window.__swarm.form();
    window.__swarm.setParticleSize(2.4);
  });
  await new Promise((r) => setTimeout(r, 1200));
  await page.screenshot({ path: "/private/var/folders/7p/cgqm4r4s6kn72c_g83qg8j180000gp/T/opencode/canvas-dots.png" });

  const errors = logs.filter((l) => l.startsWith("pageerror") || l.startsWith("error"));
  console.log("ERRORS:", JSON.stringify(errors));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
