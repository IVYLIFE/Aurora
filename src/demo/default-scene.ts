/**
 * The built-in image. Drawn on a transparent canvas so the sampler only turns
 * the scene itself into particles (no wasted dots on empty background).
 */
export function createDefaultScene(): HTMLCanvasElement {
    const size = 1000;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const g = canvas.getContext("2d");
    if (!g) return canvas;

    g.lineCap = "round";
    g.lineJoin = "round";

    // Stars ---------------------------------------------------------------
    for (let i = 0; i < 150; i++) {
        const x = 24 + Math.random() * 952;
        const y = 20 + Math.random() * 480;
        const r = 0.5 + Math.random() * 1.5;
        g.fillStyle = `rgba(246, 231, 200, ${0.16 + Math.random() * 0.5})`;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
    }

    // Sun -----------------------------------------------------------------
    const sunX = 500;
    const sunY = 330;
    const glow = g.createRadialGradient(sunX, sunY, 20, sunX, sunY, 285);
    glow.addColorStop(0, "#fff8e2");
    glow.addColorStop(0.2, "#ffe7ad");
    glow.addColorStop(0.46, "#f7c874");
    glow.addColorStop(0.72, "rgba(238, 170, 80, 0.5)");
    glow.addColorStop(1, "rgba(238, 170, 80, 0)");
    g.fillStyle = glow;
    g.beginPath();
    g.arc(sunX, sunY, 285, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = "#fff0c7";
    g.beginPath();
    g.arc(sunX, sunY, 138, 0, Math.PI * 2);
    g.fill();

    // Orbit rings ---------------------------------------------------------
    g.strokeStyle = "rgba(246, 231, 200, 0.26)";
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(sunX, sunY, 224, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = "rgba(246, 231, 200, 0.1)";
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(sunX, sunY, 292, 0, Math.PI * 2);
    g.stroke();

    g.fillStyle = "rgba(246, 231, 200, 0.8)";
    g.beginPath();
    g.arc(sunX + 178, sunY - 118, 4.5, 0, Math.PI * 2);
    g.fill();

    // Birds ---------------------------------------------------------------
    g.strokeStyle = "rgba(246, 231, 200, 0.72)";
    g.lineWidth = 2.2;
    const bird = (x: number, y: number, s: number) => {
        g.beginPath();
        g.moveTo(x - s, y);
        g.quadraticCurveTo(x - s * 0.4, y - s * 0.7, x, y);
        g.quadraticCurveTo(x + s * 0.4, y - s * 0.7, x + s, y);
        g.stroke();
    };
    bird(688, 240, 15);
    bird(734, 278, 11);
    bird(660, 296, 8);

    // Mountains -----------------------------------------------------------
    const layer = (
        points: Array<[number, number]>,
        fill: string,
        rim: string,
        rimWidth: number,
    ) => {
        g.fillStyle = fill;
        g.beginPath();
        g.moveTo(0, 1000);
        for (const [x, y] of points) g.lineTo(x, y);
        g.lineTo(1000, 1000);
        g.closePath();
        g.fill();

        g.strokeStyle = rim;
        g.lineWidth = rimWidth;
        g.beginPath();
        points.forEach(([x, y], index) => {
            if (index === 0) g.moveTo(x, y);
            else g.lineTo(x, y);
        });
        g.stroke();
    };

    layer(
        [
            [0, 628],
            [118, 512],
            [248, 588],
            [386, 468],
            [512, 556],
            [648, 452],
            [790, 544],
            [892, 488],
            [1000, 524],
        ],
        "#3c6f7a",
        "#78adb6",
        2.6,
    );

    layer(
        [
            [0, 730],
            [158, 626],
            [322, 696],
            [472, 576],
            [624, 682],
            [762, 584],
            [892, 654],
            [1000, 618],
        ],
        "#2a5763",
        "#5b939e",
        2.2,
    );

    layer(
        [
            [0, 828],
            [158, 738],
            [342, 796],
            [520, 692],
            [692, 796],
            [842, 726],
            [1000, 778],
        ],
        "#183f4b",
        "#457d8a",
        2,
    );

    // Water reflections ---------------------------------------------------
    for (let i = 0; i < 30; i++) {
        const y = 842 + i * 5.1;
        const width = 24 + Math.random() * 180;
        const x = 500 - width / 2 + (Math.random() - 0.5) * 120;
        g.fillStyle = `rgba(247, 200, 116, ${0.1 + Math.random() * 0.22})`;
        g.fillRect(x, y, width, 1.4);
    }

    return canvas;
}
