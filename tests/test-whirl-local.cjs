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

    // Mark user as interacting to cancel intro timers, then set Whirl as the
    // motion mode in the tune panel and Free pattern.
    await pg.evaluate(() => {
        document
            .querySelector("#stage")
            .dispatchEvent(new PointerEvent("pointerdown", { clientX: 720, clientY: 450, button: 0 }));
    });
    await new Promise((r) => setTimeout(r, 200));

    await pg.click("#tuneBtn");
    await new Promise((r) => setTimeout(r, 300));
    await pg.evaluate(() => {
        const p = [...document.querySelectorAll(".pill[data-motion]")].find((b) => b.dataset.motion === "3");
        if (p) p.click();
    });
    await new Promise((r) => setTimeout(r, 200));

    // Pause & seed swarm in scattered state, then simulate cursor.
    await pg.evaluate(() => {
        const s = window.__swarm;
        s.pause();
        s.setAutoQuality(false);
        s.setPattern("Free");
        s.scatter();
        for (let k = 0; k < 120; k++) s.update(1 / 60);
        s.setHeld(false);
    });
    await new Promise((r) => setTimeout(r, 300));

    // Move pointer to top-right; particles within radius should orbit there.
    await pg.mouse.move(1100, 250, { steps: 10 });
    await new Promise((r) => setTimeout(r, 150));
    for (let i = 0; i < 60; i++) {
        await pg.evaluate(() => {
            window.__swarm.update(1 / 60);
            window.__swarm.renderer.draw(
                window.__swarm.x,
                window.__swarm.y,
                window.__swarm.sizes,
            );
        });
        await new Promise((r) => setTimeout(r, 16));
    }
    await pg.screenshot({ path: OUT + "whirl-local-topright.png" });

    // Move pointer to bottom-left.
    await pg.mouse.move(300, 700, { steps: 10 });
    await new Promise((r) => setTimeout(r, 200));
    for (let i = 0; i < 60; i++) {
        await pg.evaluate(() => {
            window.__swarm.update(1 / 60);
            window.__swarm.renderer.draw(
                window.__swarm.x,
                window.__swarm.y,
                window.__swarm.sizes,
            );
        });
        await new Promise((r) => setTimeout(r, 16));
    }
    await pg.screenshot({ path: OUT + "whirl-local-bottomleft.png" });

    await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
