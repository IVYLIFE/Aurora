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
        s.setRenderer("webgl");
        s.setCount(20000);
    });

    // Use rings pattern + each motion in turn.
    await pg.evaluate(() => {
        const s = window.__swarm;
        s.setPattern(3); // rings
    });

    const mot = [
        ["motion-3-whirl", 3],
        ["motion-4-drift", 4],
        ["motion-5-vortex", 5],
    ];
    for (const [name, v] of mot) {
        await pg.evaluate((v) => {
            const s = window.__swarm;
            s.setMotion(v);
            s.scatter();
            for (let k = 0; k < 180; k++) s.update(1 / 60);
        }, v);
        await new Promise((r) => setTimeout(r, 600));
        await pg.screenshot({ path: OUT + name + ".png" });
        const tag = await pg.evaluate(() => ({ motion: window.__swarm.motion, mode: window.__swarm.currentMotionMode() }));
        console.log(name, JSON.stringify(tag));
    }
    await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
