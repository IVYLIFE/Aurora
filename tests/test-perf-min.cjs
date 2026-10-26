const puppeteer = require("puppeteer-core");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: false, args: ["--no-sandbox", "--disable-background-timer-throttling", "--window-size=1440,960"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
  await page.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });
  await page.evaluate(() => { const s = window.__swarm; s.pause(); s.setAutoQuality(false); s.setRenderer("canvas2d"); s.setCount(200000); s.setTrail(1); });
  await new Promise(r => setTimeout(r, 1500));
  const fps = await page.evaluate(() => new Promise((resolve) => {
    let n = 0; const t0 = performance.now();
    const loop = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(loop); else resolve(n / ((performance.now() - t0) / 1000)); };
    requestAnimationFrame(loop);
  }));
  console.log("canvas-200k-1x-trail1", fps.toFixed(1));
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  await new Promise(r => setTimeout(r, 1500));
  const fps2 = await page.evaluate(() => new Promise((resolve) => {
    let n = 0; const t0 = performance.now();
    const loop = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(loop); else resolve(n / ((performance.now() - t0) / 1000)); };
    requestAnimationFrame(loop);
  }));
  console.log("canvas-200k-2x-trail1", fps2.toFixed(1));
  await browser.close();
})();
