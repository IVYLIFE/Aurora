const p = require("puppeteer-core");
const OUT = "/private/var/folders/7p/cgqm4r4s6kn72c_g83qg8j180000gp/T/opencode/";
(async () => {
    const b = await p.launch({
        executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        headless: false,
        args: ["--no-sandbox", "--disable-background-timer-throttling", "--window-size=1440,960"],
    });
    const pg = await b.newPage();
    await pg.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await pg.goto("http://localhost:5173/", { waitUntil: "domcontentloaded" });
    await pg.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });
    await pg.click("#tuneBtn");
    await new Promise((r) => setTimeout(r, 500));
    await pg.screenshot({ path: OUT + "10-panel-pills.png", clip: { x: 1100, y: 60, width: 320, height: 700 } });

    // Click a pattern pill (e.g., Concentric) and show its active state.
    await pg.evaluate(() => {
        const p = [...document.querySelectorAll(".pill[data-pattern]")].find(
            (b) => b.dataset.pattern === "Concentric",
        );
        if (p) p.click();
    });
    await new Promise((r) => setTimeout(r, 400));
    await pg.screenshot({ path: OUT + "11-pattern-concentric-active.png", clip: { x: 1100, y: 60, width: 320, height: 700 } });

    // Click "Whirl" motion pill.
    await pg.evaluate(() => {
        const p = [...document.querySelectorAll(".pill[data-motion]")].find(
            (b) => b.dataset.motion === "3",
        );
        if (p) p.click();
    });
    await new Promise((r) => setTimeout(r, 400));
    await pg.screenshot({ path: OUT + "12-motion-whirl-active.png", clip: { x: 1100, y: 60, width: 320, height: 700 } });

    await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
