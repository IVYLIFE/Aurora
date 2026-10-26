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
    await pg.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
    await pg.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });

    // Mark the page as user-interacted so the intro form/scatter timers
    // don't override our test-driven scatter.
    await pg.evaluate(() => {
        document
            .querySelector("#stage")
            .dispatchEvent(new PointerEvent("pointerdown", { clientX: 720, clientY: 450, button: 0 }));
    });
    await new Promise((r) => setTimeout(r, 400));

    await pg.evaluate(() => {
        const s = window.__swarm;
        s.pause();
        s.setAutoQuality(false);
        s.setRenderer("webgl");
        s.setCount(15000);
        s.setPattern("Free");
    });
    for (let k = 0; k < 30; k++) {
        await pg.evaluate(() => {
            const s = window.__swarm;
            s.scatter();
            for (let i = 0; i < 80; i++) s.update(1 / 60);
            s.renderer.draw(s.x, s.y, s.sizes);
        });
        await new Promise((r) => setTimeout(r, 80));
    }
    await pg.screenshot({ path: OUT + "wgl-free.png" });

    for (const name of ["Concentric", "Spiral", "Radial", "Swirl", "Shards"]) {
        await pg.evaluate((name) => {
            const s = window.__swarm;
            s.setPattern(name);
        }, name);
        const tag = "wgl-" + name.toLowerCase();
        await new Promise((r) => setTimeout(r, 300));
        await pg.screenshot({ path: OUT + tag + "-before.png" });
        await pg.evaluate((name) => {
            const s = window.__swarm;
            s.scatter();
            for (let i = 0; i < 80; i++) s.update(1 / 60);
            s.renderer.draw(s.x, s.y, s.sizes);
        }, name);
        await new Promise((r) => setTimeout(r, 200));
        await pg.screenshot({ path: OUT + tag + ".png" });
    }

    await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
