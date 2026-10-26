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
    const cv = () => {
      const W = s.width, H = s.height, n = s.count;
      const cells = new Float64Array(48);
      for (let i = 0; i < n; i++) {
        const cx = Math.min(7, Math.max(0, Math.floor((s.x[i] / W) * 8)));
        const cy = Math.min(5, Math.max(0, Math.floor((s.y[i] / H) * 6)));
        cells[cy * 8 + cx]++;
      }
      const mean = n / 48; let v = 0, empty = 0;
      for (const c of cells) { v += (c - mean) ** 2; if (c === 0) empty++; }
      return { cv: +(Math.sqrt(v / 48) / mean).toFixed(3), empty };
    };
    s.form();
    for (let k = 0; k < 150; k++) s.update(1 / 60);
    const before = cv();
    s.scatter();
    const out = { before, marks: {} };
    const marks = [30, 45, 60, 75, 90, 105, 120, 150, 180];
    let cur = 0;
    for (const m of marks) { for (let k = cur; k < m; k++) s.update(1 / 60); cur = m; out.marks[m] = cv(); }
    return out;
  });
  console.log(JSON.stringify(r));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
