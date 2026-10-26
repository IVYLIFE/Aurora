const puppeteer = require("puppeteer-core");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: false, args: ["--no-sandbox", "--disable-background-timer-throttling", "--window-size=1440,960"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
  await page.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });
  await page.evaluate(() => { const s = window.__swarm; s.setAutoQuality(true); s.setRenderer("canvas2d"); s.setCount(200000); s.scatter(); });
  const fps = await page.evaluate(() => new Promise((resolve) => {
    const t0 = performance.now();
    const samples = [];
    const tick = () => {
      samples.push({ t: performance.now() - t0, fps: window.__swarm.fps, n: window.__swarm.count });
      if (performance.now() - t0 < 10000) requestAnimationFrame(tick);
      else resolve(samples);
    };
    requestAnimationFrame(tick);
  }));
  // Sample at coarse intervals
  const pick = fps.filter((s, i) => i % 30 === 0 || s.n !== fps[i - 1]?.n);
  console.log(pick.map(s => `t=${(s.t/1000).toFixed(2)}s n=${s.n} fps=${s.fps.toFixed(1)}`).join("\n"));
  await browser.close();
})();
