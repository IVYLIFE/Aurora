const p = require("puppeteer-core");
(async () => {
  const b = await p.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const pg = await b.newPage();
  await pg.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
  await pg.click("#tuneBtn");
  const css = await pg.evaluate(() => {
    for (const s of document.styleSheets) {
      try {
        const r = [];
        for (const rule of s.cssRules) {
          if (rule.cssText.includes("field-note")) r.push(rule.cssText);
        }
        if (r.length) return r;
      } catch (e) {}
    }
    return null;
  });
  console.log(JSON.stringify(css, null, 2));
  await b.close();
})();
