/** Draws the sharing images and the touch icon from the landing page's artwork. */
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const root = new URL("../", import.meta.url);
const read = (path, encoding) => readFile(new URL(path, root), encoding);
const art = await read("web/src/mailbox.webp", "base64");
const font = await read("web/src/dm-sans.woff2", "base64");
const mark = await read("web/public/mailonym.svg", "utf8");

// The repository card keeps clear of the 80 pixels GitHub may crop.
const card = (x, y) => `<style>
@font-face { font-family: "DM Sans"; src: url(data:font/woff2;base64,${font}); font-weight: 100 1000; }
* { margin: 0; }
body { position: relative; height: 100vh; overflow: hidden; background: #fdfcf8; color: #10192c; font-family: "DM Sans"; }
img { position: absolute; right: ${x - 40}px; top: 50%; width: 690px; translate: 0 -50%; mix-blend-mode: multiply; }
.brand { position: absolute; left: ${x}px; top: ${y}px; display: flex; align-items: center; gap: 14px; font: 700 40px "Times New Roman", Times, serif; }
.brand svg { width: 40px; }
h1 { position: absolute; left: ${x}px; top: 50%; translate: 0 -50%; font: 700 84px/1 "Times New Roman", Times, serif; letter-spacing: -.03em; }
h1 span { color: #1848d8; }
p { position: absolute; left: ${x}px; bottom: ${y}px; color: #465064; font-size: 28px; }
</style>
<img src="data:image/webp;base64,${art}">
<div class="brand">${mark}Mailonym</div>
<h1>Every<br>address.<br><span>One inbox.</span></h1>
<p>Free, self-hosted email client</p>`;

const images = [
  ["web/public/social.png", 1200, 630, card(64, 56)],
  ["docs/assets/social-preview.png", 1280, 640, card(88, 88)],
  [
    "web/public/apple-touch-icon.png",
    180,
    180,
    `<style>*{margin:0}body{display:grid;place-items:center;height:100vh;background:#fdfcf8}svg{width:100px}</style>${mark}`,
  ],
];

await mkdir(new URL("docs/assets/", root), { recursive: true });
const browser = await chromium.launch();
try {
  for (const [path, width, height, html] of images) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.setContent(html);
    await page.evaluate("document.fonts.ready");
    await page.screenshot({
      path: decodeURIComponent(new URL(path, root).pathname).replace(/^\/(\w:)/, "$1"),
    });
    await page.close();
    console.log(path);
  }
} finally {
  await browser.close();
}
