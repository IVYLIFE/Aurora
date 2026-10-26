const puppeteer = require("puppeteer-core");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: "new",
    args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
  await page.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });
  const r = await page.evaluate(() => {
    const s = window.__swarm;
    s.pause(); s.setAutoQuality(false); s.setRenderer("webgl"); s.setCount(60000);
    s.form();
    for (let k = 0; k < 180; k++) s.update(1 / 60);
    // Movement per frame once fully formed, with pointer parked in the middle.
    s.pointerActive = true; s.pointerX = s.width / 2; s.pointerY = s.height / 2;
    let maxStep = 0, sumStep = 0;
    const px = Float32Array.from(s.x), py = Float32Array.from(s.y);
    for (let k = 0; k < 30; k++) {
      s.update(1 / 60);
      for (let i = 0; i < s.count; i += 97) {
        const d = Math.hypot(s.x[i] - px[i], s.y[i] - py[i]);
        if (d > maxStep) maxStep = d;
        sumStep += d;
        px[i] = s.x[i]; py[i] = s.y[i];
      }
    }
    return { fw: s.formWeight, maxStep: +maxStep.toFixed(4), avgStep: +(sumStep / (30 * Math.ceil(s.count / 97)) * 1000).toFixed(4) };
  });
  console.log("formed-stability", JSON.stringify(r));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
