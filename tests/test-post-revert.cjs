const p = require("puppeteer-core");
(async () => {
    const b = await p.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
    const pg = await b.newPage();
    await pg.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await pg.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
    await pg.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });
    await new Promise(r => setTimeout(r, 1500));
    await pg.screenshot({ path: "/private/var/folders/7p/cgqm4r4s6kn72c_g83qg8j180000gp/T/opencode/post-revert-default.png" });
    await b.close();
})();
