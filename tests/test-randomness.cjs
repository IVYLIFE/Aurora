const puppeteer = require("puppeteer-core");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: false, args: ["--no-sandbox", "--disable-background-timer-throttling", "--window-size=1440,960"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
  await page.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });
  await page.evaluate(() => { window.__swarm.setAutoQuality(true); window.__swarm.setRenderer("canvas2d"); window.__swarm.setCount(150000); window.__swarm.scatter(); });
  await new Promise(r => setTimeout(r, 1500));

  // Sample scatter a few times by deterministic click on #scatterBtn.
  const beforeEach = async (idx) => {
    return await page.evaluate((idx) => {
      const s = window.__swarm;
      s.form();
      // step until formed
      for (let k = 0; k < 120; k++) s.update(1/60);
      s.scatter();
      // record positions during 0.3s
      const trail = [];
      for (let k = 0; k < 18; k++) {
        s.update(1/60);
        trail.push([s.x[Math.floor(s.count * 0.17)], s.y[Math.floor(s.count * 0.17)]]);
      }
      return { trail, count: s.count, scatterSeed: s.scatterSeed };
    }, idx);
  };
  for (let i = 0; i < 4; i++) {
    const r = await beforeEach(i);
    console.log("iter " + i, "n=" + r.count, "seed=" + r.scatterSeed, "first3=" + r.trail.slice(0,3).map(p => p.map(v => v.toFixed(2))));
  }
  await browser.close();
})();
