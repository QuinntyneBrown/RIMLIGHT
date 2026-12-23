import { chromium } from "../../frontend/node_modules/playwright/index.mjs";
import { createServer } from "../../frontend/node_modules/vite/dist/node/index.js";
import { pathToFileURL } from "node:url";
import { deck, dir } from "./common.mjs";
const { default: capture } = await import(pathToFileURL(deck + "/capture.mjs"));
const server = await createServer({
  root: "frontend",
  server: { host: "127.0.0.1" },
});
await server.listen();
try {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ["--enable-unsafe-swiftshader", "--mute-audio"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1920, height: 1080 },
      serviceWorkers: "block",
    });
    const url = server.resolvedUrls.local[0];
    await page.route("**/*", (r) =>
      r.request().url().startsWith(url) ? r.continue() : r.abort(),
    );
    page.setDefaultTimeout(90000);
    await page.goto(url);
    await capture(page, async (shot) => {
      await page.screenshot({ path: dir + "/" + shot + ".png" });
      console.log(shot);
    });
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
