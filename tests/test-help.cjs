const puppeteer = require("puppeteer-core");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const OUT = "/private/var/folders/7p/cgqm4r4s6kn72c_g83qg8j180000gp/T/opencode/";
(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
  await page.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });
  await page.click("#tuneBtn");
  await new Promise(r => setTimeout(r, 300));
  const hidden = await page.evaluate(() => {
    const summarys = [...document.querySelectorAll("details.info summary")];
    return { notesFound: summarys.length, hiddenOrDisplay: summarys.map(n => getComputedStyle(n).display).slice(0, 4), panelOpacity: getComputedStyle(document.body).opacity };
  });
  console.log("default-hidden", JSON.stringify(hidden));
  // hover over "Trails" field
  await page.hover('label.field');
  await new Promise(r => setTimeout(r, 200));
  await page.screenshot({ path: OUT + "08-help-hidden.png" });
  // Programmatically focus the trail slider to trigger :focus-within.
  await page.evaluate(() => {
    document.querySelector("#trailRange").focus();
    document.querySelectorAll(".field-note").forEach(n => console.log(n.classList, getComputedStyle(n).display));
  });
  const afterFocus = await page.evaluate(() => {
    const notes = [...document.querySelectorAll(".field-note")];
    return {
      focused: document.activeElement?.id,
      displays: notes.map(n => getComputedStyle(n).display),
    };
  });
  console.log("after-focus-trail", JSON.stringify(afterFocus));
  await page.screenshot({ path: OUT + "09-help-show.png", clip: { x: 1100, y: 80, width: 320, height: 800 } });
  await browser.close();
})();
