// Renders the simulated Mac desktop to PNGs used as the MacBook's screen in Blender.
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "../../../frontend/node_modules/playwright/index.mjs";
import { createServer } from "../../../frontend/node_modules/vite/dist/node/index.js";
const out = resolve(".cache/video/02-plug-in-and-play");
mkdirSync(out, { recursive: true });
const server = await createServer({ root: resolve("."), configFile: false, logLevel: "error", server: { host: "127.0.0.1", port: 5199, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
await server.listen();
const browser = await chromium.launch({ channel: "chromium" });
try {
  const origin = server.resolvedUrls.local[0];
  const page = await browser.newPage({ viewport: { width: 1512, height: 945 }, deviceScaleFactor: 1.5 });
  await page.goto(origin + "docs/videos/01-nine-clouds/slides.html");
  await page.setContent('<body style="margin:0">');
  await page.addScriptTag({ type: "module", content: `import { macDesktop } from "${origin}docs/videos/02-plug-in-and-play/mac.js"; window.mac = macDesktop(); document.body.append(mac);` });
  await page.waitForFunction(() => window.mac);
  for (const [name, state] of [["desk", {}], ["conn", { settings: 1, blue: 1, found: 1, connected: 1 }]]) {
    await page.evaluate((s) => mac.set(s), state);
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${out}/tex-${name}.png` });
  }
} finally {
  await browser.close();
  await server.close();
}
