const p = require("puppeteer-core");
(async () => {
    const b = await p.launch({
        executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        headless: "new",
        args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    });
    const pg = await b.newPage();
    const logs = [];
    pg.on("console", (m) => logs.push(m.type() + " " + m.text()));
    pg.on("pageerror", (e) => logs.push("PAGEERROR " + e.message));
    await pg.goto("http://localhost:5173/", { waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 1500));
    const swarm = await pg.evaluate(() => ({
        exists: !!window.__swarm,
        count: window.__swarm?.count ?? null,
        kind: window.__swarm?.renderer?.kind ?? null,
        crashed: undefined,
    }));
    console.log("SWARM", JSON.stringify(swarm));
    console.log("LOGS", JSON.stringify(logs.slice(0, 20)));
    await b.close();
})();
