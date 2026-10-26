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

    await pg.evaluate(() => {
        const s = window.__swarm;
        s.pause();
        s.setAutoQuality(false);
        s.setRenderer("canvas2d");
        s.setCount(15000);
    });

    const paras = [
        ["pattern-1-free", "Free"],
        ["pattern-2-concentric", "Concentric"],
        ["pattern-3-spiral", "Spiral"],
        ["pattern-4-radial", "Radial"],
        ["pattern-5-swirl", "Swirl"],
        ["pattern-6-shards", "Shards"],
    ];
    for (const [name, v] of paras) {
        await pg.evaluate((v) => {
            const s = window.__swarm;
            s.setPattern(v);
            s.scatter();
            for (let k = 0; k < 240; k++) s.update(1 / 60);
        }, v);
        await new Promise((r) => setTimeout(r, 600));
        await pg.screenshot({ path: OUT + name + ".png" });
        const tag = await pg.evaluate(() => ({ p: window.__swarm.pattern, mode: window.__swarm.currentPatternMode() }));
        console.log(name, JSON.stringify(tag));
    }

    await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
