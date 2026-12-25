// Records the real game: menus through the simulated pad, then deterministic plays and highlights.
// GAME_URL=http://127.0.0.1:5173/ node docs/videos/02-plug-in-and-play/capture.mjs [menus,plays,highlights]
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { open, record, set, tap, work, url, B } from "./rig.mjs";
const want = (process.argv[2] ?? "menus,plays,highlights").split(",");
const takes = JSON.parse(readFileSync(new URL("takes.json", import.meta.url)));
const settings = { quality: "ultra", hints: false };
const press = (b, at, hold = 4) => (i) => (i === at ? { b: { [b]: 1 } } : i === at + hold ? { b: { [b]: 0 } } : null);
const both = (...f) => (i) => { const s = f.map((x) => x(i)).filter(Boolean); return s.length ? Object.assign({}, ...s, { b: Object.assign({}, ...s.map((x) => x.b ?? {})) }) : null; };

if (want.includes("menus")) {
  const { browser, page } = await open({ connected: false });
  await page.evaluate((s) => app.updateSettings(s), settings);
  await page.waitForTimeout(1500);
  await record(page, "title", 240, async (i) => { if (i === 112) await page.evaluate(() => (xpad.connected = true)); return press(B.A, 150)(i); });
  await page.waitForTimeout(5000); // let the greeting clear
  await record(page, "menu", 60, press(B.A, 45));
  await page.waitForTimeout(600);
  await record(page, "team", 70, press(B.A, 52));
  await page.waitForTimeout(300);
  await record(page, "draft", 210, both(press(B.A, 30), press(B.A, 95), press(B.A, 130)));
  for (let i = 0; i < 12; i++) {
    const text = await page.evaluate(() => document.body.innerText);
    if (/PICK A COURT/i.test(text)) break;
    await tap(page, B.A); await page.waitForTimeout(700);
  }
  await record(page, "versus", 50, press(B.A, 40));
  await page.waitForTimeout(400);
  await record(page, "court", 100, both(press(B.RIGHT, 18), press(B.LEFT, 42), press(B.RIGHT, 64), press(B.A, 90)));
  await page.waitForFunction(() => app.live);
  await record(page, "intro", 120);
  await browser.close();
}

async function match(page, take) {
  await page.evaluate(async (k) => {
    const src = (p) => import(/* @vite-ignore */ "/src/" + p);
    const [{ createLocalSession }, { validateMatchConfig }, R, P] = await Promise.all([src("match/session.js"), src("match/config.js"), src("catalog/rules.js"), k.kind ? import(/* @vite-ignore */ k.plays) : null]);
    const cfg = validateMatchConfig({ seed: k.seed, court: k.court, rules: k.kind ? P.rules : k.rules, athletes: (k.kind ? P.cast : k.ath).map((id) => app.character(id)), slots: k.kind ? [{ team: 0, athlete: 0, lock: false, name: "PLAYER 1" }] : [] });
    // Rehearse the play first, then replay its exact inputs through the application.
    const slots = k.kind ? [0] : [], cmds = [];
    if (k.kind) { const s = createLocalSession(cfg, slots), p = P.player(k.kind, k.v, R); for (let t = 0; t < k.to + 400; t++) { const c = p.next(s.view); cmds.push({ ...c }); s.advance(1 / 60, () => c); } }
    let n = 0;
    app.updateSettings({ camera: k.camera ?? "playmaker", cameraDistance: k.distance ?? "near" });
    await app.open("pickup", null, slots.map(() => null), () => {
      const s = createLocalSession(cfg, slots);
      for (; n < k.from - 40; n++) s.advance(1 / 60, () => cmds[n] ?? R.neutralCommand);
      return s;
    }, cfg);
    app.sample = () => cmds[n++] ?? R.neutralCommand;
    app.pause = () => {};
  }, { ...take, plays: "data:text/javascript;base64," + readFileSync(new URL("plays.mjs", import.meta.url)).toString("base64") });
}
const list = [...(want.includes("plays") ? takes.plays : []), ...(want.includes("highlights") ? takes.highlights : [])].filter((k) => !process.argv[3] || process.argv[3].split(",").includes(k.name));
if (list.length) {
  for (const take of list) {
    const { browser, page } = await open();
    await page.evaluate((s) => app.updateSettings(s), settings);
    await page.evaluate(() => rig.manual(true));
    // Loading needs frames, so keep the clock moving until the match exists, then freeze on entry.
    await page.evaluate(() => rig.manual(false));
    await page.evaluate(() => { const o = app.open.bind(app); app.open = async (...a) => { const r = await o(...a); rig.manual(true); return r; }; });
    await match(page, take);
    await page.evaluate(() => app.slip.classList.remove("on"));
    for (let i = 0; i < 20; i++) await page.evaluate(() => rig.step(1000 / 30, 2)); // camera settles
    await record(page, take.name, Math.round((take.to - take.from) / 2));
    await browser.close();
  }
}
