const p = require("puppeteer-core");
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

    const r = await pg.evaluate(() => {
        const s = window.__swarm;
        s.pause();
        s.setAutoQuality(false);
        s.setRenderer("canvas2d");
        s.setCount(20000);
        s.scatter();
        const W = s.width, H = s.height, cx = W / 2, cy = H / 2;

        const stats = (n, ix, iy) => {
            const r = new Float64Array(8);    // histogram of distance from centre
            let min = Infinity, max = -Infinity, sumR = 0;
            for (let i = 0; i < n; i++) {
                const dx = ix[i] - cx, dy = iy[i] - cy;
                const d = Math.hypot(dx, dy);
                if (d < min) min = d;
                if (d > max) max = d;
                sumR += d;
                r[Math.min(7, Math.floor((d / (Math.hypot(W, H) / 2)) * 8))]++;
            }
            const mean = sumR / n;
            const cvF = () => {
                const mean = r.reduce((a, b) => a + b, 0) / 8;
                const v = r.reduce((a, b) => a + (b - mean) ** 2, 0) / 8;
                return Math.sqrt(v) / mean;
            };
            return { cx, cy, min, max, mean, histCV: cvF(), hist: Array.from(r).map((v) => Math.round(v / n * 100)) };
        };

        const result = {};
        for (let p = 1; p <= 10; p++) {
            s.setPattern(p); // 1..10 integer steps
            s.scatter();
            for (let k = 0; k < 240; k++) s.update(1 / 60);
            result[p] = {
                pattern: s.pattern,
                mode: s.currentPatternMode(),
                homes: stats(s.count, s.ix, s.iy),
                positions: stats(s.count, s.x, s.y),
            };
        }
        return result;
    });
    console.log(JSON.stringify(r, null, 2));
    await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
