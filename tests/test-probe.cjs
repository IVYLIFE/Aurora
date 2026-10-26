const puppeteer = require("puppeteer-core");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: "new",
    args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
  await page.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });
  await page.evaluate(() => { window.__swarm.setRenderer("canvas2d"); window.__swarm.setCount(40000); window.__swarm.setAutoQuality(false); });
  await new Promise(r => setTimeout(r, 1000));
  const probe = () => page.evaluate(() => ({ e: +window.__swarm.elapsed.toFixed(3), fw: +window.__swarm.formWeight.toFixed(3), fps: +window.__swarm.fps.toFixed(1), n: window.__swarm.count, held: window.__swarm.held, latched: window.__swarm.latched, autoQ: window.__swarm.autoQuality }));
  console.log("before", JSON.stringify(await probe()));
  await page.evaluate(() => window.__swarm.form());
  for (let i = 0; i < 6; i++) {
    await new Promise(r => setTimeout(r, 250));
    console.log("t" + (i + 1) * 250, JSON.stringify(await probe()));
  }
  await page.evaluate(() => window.__swarm.scatter());
  for (let i = 0; i < 8; i++) {
    await new Promise(r => setTimeout(r, 250));
    console.log("s" + (i + 1) * 250, JSON.stringify(await probe()));
  }
  await browser.close();
})();
