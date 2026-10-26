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

  // Canvas + 100k through the real UI controls.
  await page.click('[data-renderer="canvas2d"]');
  await page.evaluate(() => {
    const el = document.querySelector("#countRange");
    el.value = "100000";
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await new Promise(r => setTimeout(r, 600));
  const state = await page.evaluate(() => ({
    count: window.__swarm.count,
    kind: window.__swarm.renderer.kind,
    label: document.querySelector("#countVal").textContent,
    sliderMax: document.querySelector("#countRange").max,
  }));
  console.log("ui-canvas-count", JSON.stringify(state));

  await page.click("#tuneBtn");
  await new Promise(r => setTimeout(r, 500));
  const panel = await page.evaluate(() => {
    const p = document.querySelector("#panel");
    return {
      notes: p.querySelectorAll(".field-note").length,
      scrollH: p.scrollHeight,
      clientH: p.clientHeight,
      overflow: getComputedStyle(p).overflowY,
    };
  });
  console.log("panel", JSON.stringify(panel));
  await page.screenshot({ path: OUT + "06-panel.png" });

  // Mobile layout.
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await new Promise(r => setTimeout(r, 900));
  await page.screenshot({ path: OUT + "07-mobile-panel.png" });
  const mobile = await page.evaluate(() => {
    const p = document.querySelector("#panel");
    return { scrollH: p.scrollHeight, clientH: p.clientHeight, count: window.__swarm.count };
  });
  console.log("mobile", JSON.stringify(mobile));

  // Back to WebGL and verify auto count.
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.evaluate(() => { window.__swarm.setRenderer("webgl"); window.__swarm.setAutoCount(); });
  await new Promise(r => setTimeout(r, 500));
  console.log("webgl-auto", await page.evaluate(() => window.__swarm.count));

  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
