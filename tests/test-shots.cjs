const puppeteer = require("puppeteer-core");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const OUT = "/private/var/folders/7p/cgqm4r4s6kn72c_g83qg8j180000gp/T/opencode/";
(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: "new",
    args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
  await page.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });
  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: OUT + "01-default.png" });

  // Force canvas, small count + large dots to inspect shape.
  await page.evaluate(() => {
    const s = window.__swarm;
    s.pause();
    s.setRenderer("canvas2d");
    s.setAutoQuality(false);
    s.setCount(6000);
    s.setParticleSize(2.2);
    s.form();
    for (let k = 0; k < 150; k++) s.update(1/60);
  });
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: OUT + "02-canvas-dots.png" });
  await page.screenshot({ path: OUT + "02b-canvas-dots-crop.png", clip: { x: 520, y: 300, width: 420, height: 300 } });

  // Canvas formed at high count.
  await page.evaluate(() => {
    const s = window.__swarm;
    s.setParticleSize(1);
    s.setCount(100000);
    s.form();
    for (let k = 0; k < 120; k++) s.update(1/60);
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: OUT + "03-canvas-100k.png" });

  // Scatter mid-flight.
  await page.evaluate(() => {
    const s = window.__swarm;
    s.scatter();
    for (let k = 0; k < 40; k++) s.update(1/60);
  });
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: OUT + "04-canvas-scatter-mid.png" });

  // WebGL formed 300k.
  await page.evaluate(() => {
    const s = window.__swarm;
    s.setRenderer("webgl");
    s.setCount(300000);
    s.form();
    for (let k = 0; k < 120; k++) s.update(1/60);
  });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: OUT + "05-webgl-300k.png" });
  await page.screenshot({ path: OUT + "05b-webgl-crop.png", clip: { x: 520, y: 300, width: 420, height: 300 } });

  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
