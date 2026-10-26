const p = require("puppeteer-core");
(async () => {
    const b = await p.launch({
        executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        headless: false,
        args: ["--no-sandbox", "--disable-background-timer-throttling", "--window-size=1440,960"],
    });
    const pg = await b.newPage();
    pg.on("pageerror", (e) => console.log("PAGEERROR", e.message));
    pg.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log(m.type(), m.text()); });
    await pg.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await pg.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
    await pg.waitForFunction("window.__swarm && window.__swarm.count > 0", { timeout: 20000 });
    await new Promise((r) => setTimeout(r, 1200));
    const r = await pg.evaluate(() => {
        const s = window.__swarm;
        const out = {};
        out.before = { latched: s.latched, held: s.held, fw: s.formWeight, n: s.count, kind: s.renderer.kind, pattern: s.currentPatternName() };
        s.pause();
        s.setAutoQuality(false);
        s.setRenderer("webgl");
        s.setCount(12000);
        s.setPattern("Concentric");
        out.afterSetup = { latched: s.latched, held: s.held, fw: s.formWeight, n: s.count, pattern: s.currentPatternName() };
        s.scatter();
        out.afterScatter = { latched: s.latched, held: s.held, fw: s.formWeight };
        for (let k = 0; k < 200; k++) s.update(1 / 60);
        out.afterStep = { fw: s.formWeight, latched: s.latched };
        // Sample some velocities
        const samples = [];
        for (let i = 0; i < 5; i++) {
            samples.push({ i, x: s.x[i], y: s.y[i], vx: s.vx[i], vy: s.vy[i] });
        }
        out.samples = samples;
        out.homeSamples = Array.from(s.ix.slice(0, 5));
        out.homeY = Array.from(s.iy.slice(0, 5));
        out.width = s.width;
        out.height = s.height;
        return out;
    });
    console.log(JSON.stringify(r, null, 2));
    await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
