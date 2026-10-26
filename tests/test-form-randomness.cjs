const puppeteer = require("puppeteer-core");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: false, args: ["--no-sandbox", "--disable-background-timer-throttling", "--window-size=1440,960"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
  await page.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });
  await page.evaluate(() => { const s = window.__swarm; s.pause(); s.setAutoQuality(false); s.setRenderer("webgl"); s.setCount(60000); });
  const r = await page.evaluate(() => {
    const s = window.__swarm;
    const out = [];
    for (let i = 0; i < 5; i++) {
      s.scatter();
      for (let k = 0; k < 200; k++) s.update(1/60);
      const beforeForm = s.formSeed || 0;
      s.form();
      const afterForm = s.formSeed || 0;
      // pick particle->target tu/tv at a few indices
      const m = s.count;
      const sample = [];
      for (let j = 0; j < 6; j++) sample.push(+s.tu[(j * 5117) % m].toFixed(4));
      out.push({ seed: afterForm, sample });
    }
    return out;
  });
  console.log(JSON.stringify(r));
  await browser.close();
})();
