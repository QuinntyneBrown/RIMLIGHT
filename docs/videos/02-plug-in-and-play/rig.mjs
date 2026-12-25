// Deterministic capture rig. Owns the page clock so every gameplay frame lands on an exact
// 1/30 s step, and feeds the real input router a simulated standard-mapping Xbox pad.
import { chromium } from "../../../frontend/node_modules/playwright/index.mjs";
import { mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

export const work = resolve(".cache/video/02-plug-in-and-play");
export const url = process.env.GAME_URL ?? "http://127.0.0.1:5173/";
export const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };

function clock() {
  const real = { raf: requestAnimationFrame.bind(window), now: performance.now.bind(performance), date: Date.now.bind(Date) };
  let t = 0, last = real.now(), id = 1, manual = false;
  const epoch = real.date();
  let rafs = new Map();
  const timers = new Map();
  performance.now = () => t;
  Date.now = () => epoch + t;
  window.requestAnimationFrame = (f) => (rafs.set(++id, f), id);
  window.cancelAnimationFrame = (n) => rafs.delete(n);
  window.setTimeout = (f, ms = 0, ...a) => (timers.set(++id, { at: t + (+ms || 0), f, a }), id);
  window.setInterval = (f, ms = 0, ...a) => (timers.set(++id, { at: t + (+ms || 0), f, a, every: Math.max(4, +ms || 0) }), id);
  window.clearTimeout = window.clearInterval = (n) => timers.delete(n);
  function tick(dt) {
    t += dt;
    for (const [n, x] of [...timers].sort((a, b) => a[1].at - b[1].at)) {
      if (x.at > t || !timers.has(n)) continue;
      if (x.every) x.at = t + x.every;
      else timers.delete(n);
      typeof x.f === "function" && x.f(...x.a);
    }
    const now = rafs;
    rafs = new Map();
    for (const f of now.values()) f(t);
  }
  const paused = new WeakSet();
  function animations(dt) {
    for (const a of document.getAnimations()) {
      if (a.timeline !== document.timeline) continue; // scroll-driven
      if (!paused.has(a)) { a.pause(); paused.add(a); continue; }
      const end = a.effect?.getComputedTiming().endTime ?? Infinity;
      const next = (a.currentTime ?? 0) + dt;
      if (next >= end) a.finish();
      else a.currentTime = next;
    }
  }
  const loop = () => {
    const n = real.now();
    if (!manual) tick(Math.min(50, n - last));
    last = n;
    real.raf(loop);
  };
  real.raf(loop);
  // Loading can continue while a page has no rendered frames.
  window.rig = {
    manual(on) { manual = on; if (!on) for (const a of document.getAnimations()) a.play(); },
    async step(ms, parts = 2) {
      for (let i = 0; i < parts; i++) { tick(ms / parts); await null; }
      animations(ms);
      await new Promise((r) => real.raf(r));
    },
  };
  const pad = { connected: false, id: "Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)", index: 0, mapping: "standard", timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), vibrationActuator: null };
  window.xpad = pad;
  Object.defineProperty(navigator, "getGamepads", { value: () => (pad.connected ? [pad] : []) });
  Object.defineProperty(document, "hidden", { value: false });
}

export async function open({ width = 1920, height = 1080, profile = null, connected = true } = {}) {
  const browser = await chromium.launch({
    channel: "chromium",
    args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio", "--autoplay-policy=no-user-gesture-required"],
  });
  const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: "block" });
  page.setDefaultTimeout(90000);
  await page.route("**/*", (r) => (new URL(r.request().url()).origin === new URL(url).origin ? r.continue() : r.abort()));
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  await page.addInitScript(clock);
  if (profile) await page.addInitScript((p) => localStorage.setItem("rimlight.profile.v1", JSON.stringify(p)), profile);
  await page.goto(url + "?inspect");
  await page.waitForFunction(() => window.app && !document.querySelector(".boot:not(.gone)"));
  await page.waitForTimeout(1500);
  if (connected) await page.evaluate(() => (xpad.connected = true));
  return { browser, page };
}
export const set = (page, s) =>
  page.evaluate((s) => {
    if (s.axes) xpad.axes = s.axes;
    for (const [i, v] of Object.entries(s.b ?? {})) xpad.buttons[i] = { pressed: v > 0.1, touched: v > 0, value: v };
  }, s);
export async function tap(page, b, ms = 90) {
  await set(page, { b: { [b]: 1 } });
  await page.waitForTimeout(ms);
  await set(page, { b: { [b]: 0 } });
  await page.waitForTimeout(450);
}
// Record frames at 30 fps. `act(i)` may return pad state for that frame.
export async function record(page, name, frames, act = () => null, { quality = 93, parts = 2 } = {}) {
  const dir = work + "/clips/" + name;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  await page.evaluate(() => rig.manual(true));
  for (let i = 0; i < frames; i++) {
    const s = await act(i);
    if (s) await set(page, s);
    await page.evaluate((p) => rig.step(1000 / 30, p), parts);
    await page.screenshot({ path: `${dir}/${String(i).padStart(4, "0")}.jpg`, type: "jpeg", quality, animations: "allow" });
  }
  await page.evaluate(() => rig.manual(false));
  console.log("clip", name, frames);
}
