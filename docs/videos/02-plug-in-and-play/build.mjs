// Renders film.html frame by frame and encodes the master.
//   node docs/videos/02-plug-in-and-play/build.mjs --stills 3,12.5,40     review frames only
//   node docs/videos/02-plug-in-and-play/build.mjs                        full 1080p master
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, existsSync, statSync } from "node:fs";
import { resolve, basename } from "node:path";
import { chromium } from "../../../frontend/node_modules/playwright/index.mjs";
import { createServer } from "../../../frontend/node_modules/vite/dist/node/index.js";
const name = "02-plug-in-and-play", root = resolve("."), work = resolve(".cache/video", name), FPS = 30;
const arg = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const server = await createServer({
  root, configFile: false, logLevel: "error", appType: "mpa", server: { host: "127.0.0.1", port: 5199, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
  plugins: [{ name: "count", configureServer: (s) => void s.middlewares.use("/__count", (q, r) => { const d = `${work}/clips/${basename(q.url)}`; r.end(JSON.stringify({ n: existsSync(d) ? readdirSync(d).filter((f) => f.endsWith(".jpg")).length : 0 })); }) }],
});
await server.listen();
const browser = await chromium.launch({ channel: "chromium", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const open = async () => {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  await page.goto(`${server.resolvedUrls.local[0]}docs/videos/${name}/film.html?render`); await page.waitForFunction(() => window.film); return page;
};
try {
  const stills = arg("--stills");
  if (stills) {
    const page = await open(); mkdirSync(work + "/stills", { recursive: true });
    for (const t of stills.split(",")) { try { await page.evaluate((t) => film.render(t), +t); } catch (e) { console.log(t, e.message.split("\n")[0]); } await page.screenshot({ path: `${work}/stills/${(+t).toFixed(2).padStart(6, "0")}.jpg`, type: "jpeg", quality: 90 }); }
  } else {
    const out = work + "/frames"; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
    const total = Math.round(137.5 * FPS); let next = 0; const t0 = Date.now();
    await Promise.all(Array.from({ length: 6 }, async () => {
      const page = await open();
      for (let i = next++; i < total; i = next++) { await page.evaluate((t) => film.render(t), i / FPS); await page.screenshot({ path: `${out}/${String(i).padStart(5, "0")}.jpg`, type: "jpeg", quality: 96 }); if (i % 600 === 0) console.log(i, "/", total, Math.round((Date.now() - t0) / 1000) + "s"); }
      await page.close();
    }));
    const credit = "Music: Lemme See Yo Hands by JMHBM (Johnathon M. Horner, Beat Mekanik), https://freemusicarchive.org/music/beat-mekanik/single/lemme-see-yo-hands/, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/. Edited: rearranged, filtered, ducked and faded.";
    execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", FPS, "-i", out + "/%05d.jpg", "-i", work + "/mix.wav", "-t", "137.5", "-map", "0:v", "-map", "1:a", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-movflags", "+faststart", "-metadata", "title=RIMLIGHT: Plug In and Play", "-metadata", "comment=" + credit, `${work}/${name}.mp4`].map(String));
    console.log(`${work}/${name}.mp4`, (statSync(`${work}/${name}.mp4`).size / 1e6).toFixed(1) + " MB");
  }
} finally { await browser.close(); await server.close(); }
