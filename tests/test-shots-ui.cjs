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

    // Open panel + show a help note via focus + screenshot.
    await pg.click("#tuneBtn");
    await new Promise((r) => setTimeout(r, 300));
    await pg.focus("#springRange");
    await new Promise((r) => setTimeout(r, 500));
    await pg.screenshot({ path: OUT + "10-note-spring.png", clip: { x: 1100, y: 60, width: 320, height: 720 } });

    // Trigger a renderer toast + screenshot
    await pg.click('[data-renderer="canvas2d"]');
    await new Promise((r) => setTimeout(r, 600));
    await pg.screenshot({ path: OUT + "11-toast-bottom-right.png" });

    // Hover scatter button to see notes simultaneous with body
    await pg.focus("#countRange");
    await new Promise((r) => setTimeout(r, 400));
    await pg.screenshot({ path: OUT + "12-note-count.png", fullPage: false });
    await b.close();
})();
