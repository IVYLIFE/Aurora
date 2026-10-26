const puppeteer = require("puppeteer-core");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

async function measure(page, label) {
  const fps = await page.evaluate(() => new Promise((resolve) => {
    let n = 0;
    const t0 = performance.now();
    const loop = () => {
      n++;
      if (performance.now() - t0 < 3000) requestAnimationFrame(loop);
      else resolve(n / ((performance.now() - t0) / 1000));
    };
    requestAnimationFrame(loop);
  }));
  const info = await page.evaluate(() => ({ count: window.__swarm.count, kind: window.__swarm.renderer.kind, engineFps: window.__swarm.getFps() }));
  console.log(label, "rafFps=" + fps.toFixed(1), JSON.stringify(info));
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: false,
    args: ["--no-sandbox", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--window-size=1440,960"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  await page.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
  await page.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });
  await page.evaluate(() => { window.__swarm.setAutoQuality(false); window.__swarm.scatter(); });
  await new Promise(r => setTimeout(r, 2000));

  await page.evaluate(() => { const s = window.__swarm; s.setRenderer("webgl"); s.setCount(300000); });
  await new Promise(r => setTimeout(r, 2000));
  await measure(page, "webgl-300k@2x");

  await page.evaluate(() => { const s = window.__swarm; s.setCount(150000); });
  await new Promise(r => setTimeout(r, 1500));
  await measure(page, "webgl-150k@2x");

  await page.evaluate(() => { const s = window.__swarm; s.setRenderer("canvas2d"); s.setCount(40000); });
  await new Promise(r => setTimeout(r, 2000));
  await measure(page, "canvas-40k@2x");

  await page.evaluate(() => { const s = window.__swarm; s.setCount(100000); });
  await new Promise(r => setTimeout(r, 2000));
  await measure(page, "canvas-100k@2x");

  await page.evaluate(() => { const s = window.__swarm; s.setCount(200000); });
  await new Promise(r => setTimeout(r, 2000));
  await measure(page, "canvas-200k@2x");

  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
