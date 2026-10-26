const p = require("puppeteer-core");
const OUT = "/private/var/folders/7p/cgqm4r4s6kn72c_g83qg8j180000gp/T/opencode/";
(async () => {
    const b = await p.launch({
        executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        headless: false,
        args: ["--no-sandbox", "--disable-background-timer-throttling", "--window-size=1440,960"],
    });
    const pg = await b.newPage();
    await pg.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
    await pg.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
    await pg.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });

    await new Promise((r) => setTimeout(r, 800));
    await pg.screenshot({ path: OUT + "webgl-2x-full.png" });

    // Confirm the GL drawing buffer is the expected size at dpr 2.
    const info = await pg.evaluate(() => {
        const r = document.querySelector("#stage canvas");
        return {
            cssW: r.clientWidth,
            cssH: r.clientHeight,
            bufW: r.width,
            bufH: r.height,
        };
    });
    console.log("canvas", JSON.stringify(info));

    // Open tune panel — capture it.
    await pg.click("#tuneBtn");
    await new Promise((r) => setTimeout(r, 400));
    await pg.screenshot({ path: OUT + "panel-info-closed.png", clip: { x: 1100, y: 60, width: 320, height: 800 } });

    // Click the particles i button.
    await pg.evaluate(() => {
        const sum = document.querySelector('details.info[open] summary')
            || document.querySelector('details.info summary');
        if (sum) sum.click();
    });
    await new Promise((r) => setTimeout(r, 300));
    await pg.screenshot({ path: OUT + "panel-info-open.png", clip: { x: 1100, y: 60, width: 320, height: 800 } });

    // Switch resolution to 2× and check WebGL coverage end-to-end.
    await pg.evaluate(() => {
        const sw = window.__swarm;
        sw.pause();
        sw.setAutoQuality(false);
        sw.setRenderer("webgl");
        sw.setPattern("Free");
        sw.scatter();
        for (let k = 0; k < 120; k++) sw.update(1 / 60);
        // pick Resolution = 2x; pill-style segmented control via mini-btn.
        const r = [...document.querySelectorAll(".mini-btn")].find((b) => b.dataset.scale === "2");
        if (r) r.click();
        for (let k = 0; k < 60; k++) {
            sw.update(1 / 60);
            sw.renderer.draw(sw.x, sw.y, sw.sizes);
        }
    });
    await new Promise((r) => setTimeout(r, 400));
    await pg.screenshot({ path: OUT + "webgl-2x-scatter.png" });

    await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
