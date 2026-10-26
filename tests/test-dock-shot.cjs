const p = require("puppeteer-core");
const OUT = "/private/var/folders/7p/cgqm4r4s6kn72c_g83qg8j180000gp/T/opencode/";
(async () => {
    const b = await p.launch({
        executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        headless: "new",
        args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    });
    const pg = await b.newPage();
    await pg.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await pg.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
    await pg.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });
    await new Promise((r) => setTimeout(r, 800));
    // Set slider to mid (6) via DOM event
    await pg.evaluate(() => {
        const el = document.querySelector("#patternRange");
        el.value = "7";
        el.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await new Promise((r) => setTimeout(r, 600));
    await pg.screenshot({ path: OUT + "13-dock-pattern-slider.png", clip: { x: 380, y: 820, width: 600, height: 80 } });
    await b.close();
})();
