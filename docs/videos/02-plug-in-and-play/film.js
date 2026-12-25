// The edit. render(t) draws one frame as a pure function of time, so frames can render in parallel.
import { macDesktop } from "./mac.js";
const W = "/.cache/video/02-plug-in-and-play/", $ = (s) => document.querySelector(s), FPS = 30;
export const DURATION = 137.5;
const cl = (x) => Math.max(0, Math.min(1, x)), lin = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const io = (t, a, b) => { const x = lin(t, a, b); return x * x * x * (x * (x * 6 - 15) + 10); };
const out = (t, a, b) => 1 - (1 - lin(t, a, b)) ** 4, inn = (t, a, b) => lin(t, a, b) ** 3;
const pop = (t, a, b) => { const x = lin(t, a, b) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x ** 2; };
const show = (e, v) => { e.style.opacity = v; e.style.visibility = v > 0.003 ? "visible" : "hidden"; };
const padPos = await (await fetch(W + "pad.json")).json();
const logo = await (await fetch("../assets/mark.svg")).text();
$("#logo").innerHTML = logo; const marks = $("#logo svg").querySelectorAll("path"); $("#logo svg").removeAttribute("width");
const mac = macDesktop(); $("#mac").append(mac);
const names = "antenna bigbatch blackice breaker cannonball express extraspicy filament forklift funnelcake ladeira lanes laststop ledge matinee midnight ohm orchid pipa redwood riptide satellite steam thorn tilt trovao tumbleweed turnstile whistle zero".split(" ");
$("#grid").innerHTML = names.map((n, i) => `<div style="background:linear-gradient(160deg,${["#ff8a1f", "#4fc3ff", "#8b3dff", "#ff3d7f", "#0fb39a"][(i * 3 + (i / 10 | 0)) % 5]},#0b0a12 92%)"><img src="/frontend/public/img/portraits/${n}.webp"></div>`).join("");
{ const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d"), d = x.createImageData(512, 512); let s = 9; for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; d.data[i] = d.data[i + 1] = d.data[i + 2] = s & 255; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); $("#grain").replaceWith(Object.assign(document.createElement("div"), { id: "grain", style: `background:url(${c.toDataURL()})` })); }

// ---- picture edit: [start, end, clip, frame at time, options] ----
const f = (from, start, rate = 1) => (t) => from + (t - start) * FPS * rate;
const court = [["deepend", "The Deep End"], ["underline", "The Underline"], ["nineclouds", "Nine Clouds"], ["pier", "Saltwater Pier"], ["morro", "Morro Alto"], ["mirage", "Mirage Drive-In"], ["icebox", "The Icebox"], ["lantern", "Lantern Row"], ["glasshouse", "Glasshouse"], ["crown", "The Crown"]];
const beats = [[120, 121.25, 120.625, "icebox"], [121.25, 122.5, 121.875, "glasshouse"], [122.5, 123.75, 123.125, "lantern"], [123.75, 125, 124.375, "nineclouds"], [125, 125.625, 125.3, "deepend"], [125.625, 126.25, 125.92, "morro"], [126.25, 126.875, 126.55, "crown"], [126.875, 127.5, 127.1, "pier"]];
const dunk = (t) => { let k = 0; const s = t - 110; k = s < 2.45 ? s * 30 : s < 3.35 ? 73.5 + (s - 2.45) * 11 : 83.4 + (s - 3.35) * 30; return k; };
const cuts = [
  [0, 7.5, "3d-cold", f(0, 0), { d3: 1 }],
  [7.5, 7.8125, "hi-icebox", f(41, 7.5), { kick: 1 }], [7.8125, 8.125, "hi-lantern", f(47, 7.8125), { kick: 1 }], [8.125, 8.4375, "hi-deepend", f(41, 8.125), { kick: 1 }], [8.4375, 8.75, "hi-morro", f(41, 8.4375), { kick: 1 }],
  [8.75, 10, "hi-glasshouse", f(26, 8.75, .8), { kick: 1, dim: .5 }],
  [10, 13.125, "3d-lid", f(0, 10), { d3: 1 }], [13.125, 20, "3d-rise", f(0, 13.125), { d3: 1 }], [20, 30, "3d-batteries", f(0, 20), { d3: 1 }], [30, 35, "3d-power", f(0, 30), { d3: 1 }],
  [35, 41.875, "3d-pair", f(0, 35), { d3: 1 }], [41.875, 47.5, "3d-search", f(0, 41.875), { d3: 1 }], [47.5, 50, "3d-push", f(0, 47.5), { d3: 1 }], [60, 65, "3d-linked", f(0, 60), { d3: 1 }],
  [77.5, 85, "title", f(0, 77.5)], [85, 86.75, "menu", f(8, 85)], [86.75, 88.3, "team", f(16, 86.75)], [88.3, 90, "draft", f(12, 88.3, 2.3)], [90, 91.9, "court", f(6, 90, 1.62)], [91.9, 95, "intro", f(4, 91.9, 1.2)],
  [95, 100, "play-move", f(0, 95), { zoom: 1.16, ox: 45, oy: 72 }], [100, 102.5, "play-trick", f(2, 100, 1), { zoom: 1.3, ox: 48, oy: 80 }], [102.5, 105, "play-pass", f(6, 102.5, 1), { zoom: 1.18, ox: 52, oy: 72 }],
  [105, 110, "play-shoot", f(0, 105, .866), { zoom: 1.12, ox: 50, oy: 70 }], [110, 115, "play-dunk", dunk, { zoom: 1.08, ox: 55, oy: 60 }],
  ...court.map(([c], i) => [115 + i * .2, 115.2 + i * .2, "hi-" + c, f(36, 115 + i * .2), { kick: .5, dim: .35 }]),
  [118.1, 120, "3d-final", f(10, 118.1), { d3: 1 }],
  ...beats.map(([a, b, h, c]) => [a, b, "hi-" + c, (t) => 45 + (t - h) * FPS, { hit: h, zoom: 1.05 }]),
  [127.5, 137.6, "3d-final", f(0, 127.5), { d3: 1 }],
];
const heads = [[10.25, 12.2, "Step 1", "Unbox it"], [20.3, 23.0, "Step 2", "Load it"], [30.3, 34.7, "Step 3", "Wake it"], [35.3, 38.2, "Step 4", "Pair it"], [60.3, 62.4, "Step 5", "Connect it"], [62.62, 64.8, "Solid light", "Connected"]];
const slashes = [10, 20, 30, 35, 60, 65, 85, 86.75, 88.3, 90, 91.9, 95, 100, 102.5, 105, 110];
const flashes = [[7.5, 1], [82.5, .9], [112.5, .55], [127.5, 1], ...beats.map((b) => [b[2], .45])];
const keys = [[95.25, 97.0, "LS", "Move", "#f4efe6"], [97.0, 99.9, "RT", "Turbo", "#ff8a1f"], [100.15, 102.4, "B", "Break ankles", "#ff5148"], [102.65, 104.9, "A", "Pass", "#8dea3f"], [105.15, 109.0, "X", "Shoot", "#4fa8ff"], [109.2, 114.7, "RT + X", "Finish", "#ff8a1f"]];
// Exact press windows for the on-screen pad, in film time.
const presses = [["RT", 97.1, 100], ["B", 101.1, 101.4], ["A", 103.45, 103.7], ["X", 106.4, 107.3], ["RT", 110, 112.3], ["X", 111.35, 112.35], ["A", 82.5, 82.75], ["A", 86.2, 86.42], ["A", 87.95, 88.15], ["A", 88.55, 88.72], ["A", 89.5, 89.67], ["A", 91.72, 91.95]];
const ink = { A: "#8dea3f", B: "#ff4a3d", X: "#3d9bff", Y: "#ffc928", LS: "#fff", RT: "#ff8a1f", guide: "#fff" };

function head(t) {
  const h = heads.find((h) => t >= h[0] && t < h[1]), e = $(".head"); if (!h) return show(e, 0);
  const a = t - h[0], z = 1 - inn(t, h[1] - .25, h[1]); show(e, 1); const c = h[3] === "Connected" ? "var(--lime)" : "var(--chalk)";
  $(".chip").textContent = h[2]; $(".chip").style.opacity = out(a, 0, .2) * z; $(".chip").style.transform = `skew(-9deg) translateX(${(1 - out(a, 0, .35)) * -60}px)`;
  const b = $(".line b"); b.textContent = h[3]; b.style.color = c; b.style.transform = `translateY(${(1 - out(a, .06, .5)) * 175 + (1 - z) * -175}px) skew(${-7 - (1 - out(a, .06, .6)) * 14}deg)`;
  $(".rule").style.transform = `scaleX(${out(a, .2, .7) * z})`; e.style.transform = `scale(${1 + a * .008})`;
}
function call(sel, t, a, b, x, y, dx, dy, label) {
  const e = $(sel), v = t >= a && t < b ? 1 - inn(t, b - .2, b) : 0; show(e, v); if (!v) return; e.style.left = x + "px"; e.style.top = y + "px";
  const [i, u, s] = e.children, len = Math.hypot(dx, dy) * out(t, a, a + .35); i.style.width = len + "px"; i.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`; i.style.top = "-1px";
  u.style.transform = `translate(-50%,-50%) scale(${pop(t, a, a + .3)})`; s.textContent = label; s.style.left = dx - (dx < 0 ? 0 : 0) + "px"; s.style.top = dy - 27 + "px"; s.style.transform = `${dx < 0 ? "translateX(-100%) " : ""}scaleX(${out(t, a + .25, a + .55)})`;
}
function ring(t, a, b, x, y, r) {
  const v = t > a - .3 && t < b + .4 ? io(t, a - .3, a) * (1 - lin(t, b + .1, b + .4)) : 0, e = $("#hold"); show(e, v); if (!v) return;
  for (const c of e.children) { c.setAttribute("cx", x); c.setAttribute("cy", y); c.setAttribute("r", r * (1.2 - .2 * out(t, a - .3, a))); }
  const L = 2 * Math.PI * r; $("#arc").setAttribute("transform", `rotate(-90 ${x} ${y})`); $("#arc").style.strokeDasharray = L; $("#arc").style.strokeDashoffset = L * (1 - lin(t, a, b)); $("#arc").style.stroke = t > b ? "#c8ff3d" : "#ff8a1f";
}
const track = (t, ...k) => { let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const [a, b] = [k[i], k[i + 1]], u = io(t, a[0], b[0]); return a.slice(1).map((v, j) => mix(v, b[j + 1], u)); };
// Smooth curve through measured points, for callouts that follow a moving camera.
const curve = (t, ...p) => p.reduce((v, [a, y], i) => v + y * p.reduce((m, [b], j) => (i === j ? m : (m * (t - b)) / (a - b)), 1), 0);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
function terminal(t) {
  const c1 = "npm ci --prefix frontend", c2 = "npm --prefix frontend run dev", type = (c, a, b) => esc(c.slice(0, Math.floor(c.length * lin(t, a, b))));
  const p = '<span class="p">RIMLIGHT</span> <span class="d">%</span> ', car = (on) => (on && (t * 1.9) % 1 < .62 ? '<span class="caret"></span>' : "");
  let h = p + type(c1, 68.4, 70.3) + car(t < 70.45);
  if (t > 71.1) h += '\n\n<span class="g">added 36 packages</span><span class="d">, and audited 37 packages in 934ms</span>\n<span class="d">found 0 vulnerabilities</span>\n\n';
  else if (t > 70.45) h += '\n<span class="d">' + "⠋⠙⠹⠸⠼⠴⠦⠧"[Math.floor(t * 12) % 8] + "</span>";
  if (t > 71.1) h += p + type(c2, 72, 73.3) + car(t < 73.45);
  if (t > 73.55) h += '\n\n  <span class="g">VITE v7.3.8</span>  <span class="d">ready in</span> 96 <span class="d">ms</span>\n\n  <span class="g">➜</span>  Local:   <span class="c">http://127.0.0.1:5173/</span>';
  return h;
}
function desktop(t) {
  const e = $("#mac"), on = (t >= 49.55 && t < 60) || (t >= 65 && t < 77.5); show(e, on ? (t < 60 ? io(t, 49.55, 49.95) : 1) : 0); show($("#sim"), on && t < 77 ? 1 : 0); if (!on) return [];
  const s = { cur: null }; let cam;
  if (t < 60) {
    s.cur = track(t, [49.6, 760, 520], [49.95, 24, 14], [50.4, 24, 14], [51.1, 78, 84], [51.6, 78, 84], [52.45, 430, 240], [54.6, 430, 240], [56.5, 1108, 299], [58.6, 1108, 299], [60, 1160, 420]);
    s.menu = out(t, 50, 50.12) * (1 - lin(t, 51.5, 51.6)); s.menuHover = t > 50.85; s.settings = out(t, 51.65, 51.95); s.app = t > 51.65 ? "System Settings" : "Finder"; s.btHover = t > 52.35 && t < 52.6;
    s.blue = t > 52.62; s.found = out(t, 54.95, 55.2); s.devHover = out(t, 56.1, 56.3); s.press = t > 57.35 && t < 57.5; s.connecting = t > 57.5 && t < 58.3; s.connected = t >= 58.3;
    s.click = [50, 51.45, 52.6, 57.35].some((c) => t > c - .05 && t < c + .1);
    cam = track(t, [49.6, 756, 472, 1.27], [49.7, 756, 472, 1.27], [50.5, 330, 185, 2.6], [51.5, 330, 185, 2.6], [52.5, 756, 440, 1.62], [54.3, 756, 440, 1.62], [55.7, 880, 285, 2.35], [59.4, 880, 285, 2.5], [60, 880, 285, 2.6]);
  } else {
    s.term = out(t, 65.55, 65.95) * (t > 73.95 ? 1 : 1); s.termHTML = terminal(t); s.app = t > 73.95 ? "Google Chrome" : "Terminal"; s.chrome = out(t, 73.95, 74.25);
    const u = "127.0.0.1:5173"; s.url = u.slice(0, Math.floor(u.length * lin(t, 74.25, 74.95))); if (t > 75.05) s.page = $("#A").dataset.page;
    cam = track(t, [65, 756, 472, 1.27], [65.4, 756, 472, 1.27], [67.6, 690, 420, 1.62], [73.6, 700, 430, 1.72], [74.25, 640, 270, 1.9], [74.95, 560, 220, 2.05], [75.7, 756, 480, 1.36], [76.3, 756, 500, 1.38], [77.45, 756, 534, 1.4546]);
  }
  mac.set(s); const [x, y, z] = cam; e.style.transform = `translate(960px,540px) scale(${z}) translate(${-x}px,${-y}px)`; return t > 75.05 ? [mac.q(".pg")] : [];
}
function pad(t) {
  const menu = t >= 79.3 && t < 95, play = t >= 95 && t < 115, e = $("#pad"); const v = play ? 1 : menu ? out(t, 79.3, 79.7) * (1 - lin(t, 91.95, 92.2)) : 0;
  show(e, v); show($("#padbg"), v * (play ? .9 : 0)); if (!v) return null;
  const k = play ? .84 : .46, ent = play ? out(t, 95, 95.45) : out(t, 79.3, 79.8);
  const down = presses.filter((p) => t >= p[1] && t < p[2]).map((p) => p[0]); const face = down.find((d) => "ABXY".includes(d));
  let src = face ?? "idle", stick = t >= 95 && t < 100 ? Math.floor((t * 2.2) % 5) : t >= 110 && t < 112.3 ? 1 : -1; if (!face && stick >= 0) src = "ls" + stick;
  e.style.transformOrigin = "88% 92%"; e.style.transform = `translate(${play ? 0 : -50}px,${play ? 0 : -58}px) translateY(${(1 - ent) * 500 + Math.sin(t * 1.6) * 5}px) scale(${k * (down.length ? .985 : 1)}) rotate(${Math.sin(t * .9) * 1.1}deg)`;
  e.querySelectorAll(".g").forEach((g) => g.remove());
  const lit = [...down]; if (t >= 95 && t < 100) lit.push("LS"); if (menu && t < 82.5) lit.push(["A", "B", "X", "Y"][Math.floor(t * 5) % 4]); const cue = keys.find((q) => t >= q[0] && t < q[1]); if (cue && !down.length && cue[2].length === 1) lit.push(cue[2] + "~");
  for (const l of lit) { const soft = l.endsWith("~"), n = soft ? l[0] : l, p = padPos[n], g = document.createElement("div"); g.className = "g"; const r = n === "RT" ? 210 : n === "LS" ? 230 : soft ? 120 + 40 * Math.sin(t * 12) : 210; g.style.cssText = `left:${p[0] * 100}%;top:${p[1] * 100}%;width:${r}px;height:${r}px;background:radial-gradient(closest-side,${ink[n]} 0,${ink[n]}88 28%,transparent 100%);opacity:${soft ? .55 : .95}`; e.append(g); }
  return W + "pad/" + src + ".png";
}
function key(t) {
  const q = keys.find((q) => t >= q[0] && t < q[1]), e = $("#key"); if (!q) return show(e, 0); show(e, 1); const a = t - q[0], z = 1 - inn(t, q[1] - .2, q[1]);
  if (e.dataset.k !== q[3]) { e.dataset.k = q[3]; e.innerHTML = `<div class="btn ${q[2].length > 1 ? "w" : ""}">${q[2]}</div><div class="line"><b>${q[3]}</b></div>`; } e.style.setProperty("--c", q[4]);
  const hit = presses.some((p) => q[2].includes(p[0]) && t >= p[1] && t < p[1] + .18); e.firstChild.style.transform = `scale(${pop(a, 0, .35) * z * (hit ? .88 : 1)})`; e.firstChild.style.background = hit ? q[4] : "#0b0a12"; e.firstChild.style.color = hit ? "#0b0a12" : q[4];
  e.querySelector("b").style.transform = `translateY(${(1 - out(a, .08, .5)) * 170 - (1 - z) * 170}px) skew(-7deg)`;
}
function brand(t) {
  const L = $("#logo"), g = $("#tag"), A = t >= 8.75 && t < 10, Z = t >= 128.1; show(L, A || Z ? 1 : 0); show(g, 0); show($("#legal"), Z ? io(t, 131, 131.6) : 0); if (!A && !Z) return;
  const s = A ? 8.75 : 128.1, a = t - s, w = A ? 1400 : 1240, y = A ? 350 : 150; L.style.cssText += `;left:${960 - w / 2}px;top:${y}px;width:${w}px`; const k = A ? 1.12 - .1 * out(a, 0, .4) + a * .012 : 1 + a * .003; L.style.transform = `scale(${k})`;
  const flick = (d) => (a < d ? 0 : a < d + .07 ? 1 : a < d + .13 ? .25 : 1), on = [flick(A ? 0 : .5), flick(A ? 0 : .02), flick(A ? .06 : .2)];
  marks.forEach((m, i) => { m.style.opacity = on[i] * 1; m.style.filter = i ? `drop-shadow(0 0 ${i === 1 ? "14px #ff8a1f" : "14px #4fc3ff"}) drop-shadow(0 0 34px ${i === 1 ? "#ff8a1f" : "#4fc3ff"})` : "drop-shadow(0 0 18px #ff8a1f55)"; });
  const ts = A ? 9.1 : 129.9; if (t > ts) { show(g, out(t, ts, ts + .15)); g.textContent = A ? "plug in and play" : "Your move."; g.style.left = "960px"; g.style.top = (A ? 690 : 440) + "px"; g.style.transform = `translateX(-50%) rotate(-4deg) scale(${1.5 - .5 * out(t, ts, ts + .25)})`; }
  $("#legal").innerHTML = "Music: “Lemme See Yo Hands” by JMHBM (Johnathon M. Horner, Beat Mekanik), CC BY 4.0, edited. Gameplay captured from RIMLIGHT with simulated input.<br>Screens simulated. Computer-generated product illustration. Not affiliated with or endorsed by Microsoft or Apple. Xbox, Mac and MacBook Pro belong to their owners.";
}
function slash(t) {
  const c = slashes.find((c) => Math.abs(t - c) < .27), e = $("#slash"); show(e, c ? 1 : 0); if (!c) return; const k = lin(t, c - .27, c + .27), x = mix(-1500, 3420, k), [a, b, d] = e.children;
  a.style.cssText = `left:${x - 1250}px;width:2500px;background:#0b0a12`; b.style.cssText = `left:${x + 1250}px;width:30px;background:#ff8a1f;box-shadow:0 0 70px 14px #ff8a1f`; d.style.cssText = `left:${x - 1280}px;width:30px;background:#4fc3ff;box-shadow:0 0 70px 14px #4fc3ff`;
}
const loadInto = async (img, src) => { if (img.getAttribute("src") !== src) { img.src = src; } try { await img.decode(); } catch { throw Error("Missing frame " + src); } };
const lens = {};
export async function render(t) {
  t += 1e-4; const wait = [], cut = cuts.find((c) => t >= c[0] && t < c[1]), A = $("#A"), G = $("#glow");
  const page = Math.max(0, Math.floor((t - 77.5) * 30)); A.dataset.page = `${W}clips/title/${String(page).padStart(4, "0")}.jpg`;
  show($("#stage"), cut ? 1 : 0);
  if (cut) {
    const [a, b, name, fr, o = {}] = cut; lens[name] ??= (await (await fetch("/__count/" + name)).json()).n; const n = String(Math.max(0, Math.min(lens[name] - 1, Math.floor(fr(t) + 1e-3)))).padStart(4, "0"), src = `${W}clips/${name}/${n}.jpg`;
    wait.push(loadInto(A, src), loadInto(G, src));
    let z = o.zoom ?? 1, x = 0, y = 0, r = 0; const hit = o.hit ?? (o.kick ? a : name === "play-dunk" ? 112.5 : null);
    if (hit !== null && t >= hit) { const k = Math.exp(-(t - hit) * 7) * (o.kick ?? 1); z *= 1 + .13 * k; x = Math.sin(t * 97) * 16 * k; y = Math.cos(t * 83) * 14 * k; r = Math.sin(t * 71) * .5 * k; }
    if (t > 82.5 && t < 85) { const k = Math.exp(-(t - 82.5) * 5); z *= 1 + .08 * k; }
    if (name.startsWith("hi-")) z *= 1 + (t - a) * .035; if (name.startsWith("play")) z *= 1 + (t - a) * .012;
    const T = `translate(${x}px,${y}px) scale(${z}) rotate(${r}deg)`; for (const i of [A, G]) { i.style.transform = T; i.style.transformOrigin = `${o.ox ?? 50}% ${o.oy ?? 50}%`; }
    A.style.filter = o.dim ? `brightness(${1 - o.dim}) saturate(1.2)` : o.d3 ? "contrast(1.06) saturate(1.12)" : "none"; show(G, o.d3 ? .34 : .14);
  }
  if (t >= 118.1 && t < 120) { A.style.transform = G.style.transform = "scale(1.35)"; A.style.filter = "brightness(.75)"; }
  wait.push(...desktop(t).map((i) => loadInto(i, A.dataset.page)));
  const ps = pad(t); if (ps) wait.push(loadInto($("#pad img"), ps));
  head(t); key(t); brand(t); slash(t);
  call("#c1", t, 25.7, 27.3, 1100, 735, 430, -420, "Match + and −");
  if (t < 38) call("#c2", t, 16.4, 19.7, 1478, 425, 70, -230, "2 AA batteries");
  else { call("#c1", t, 38.0, 41.75, 846, 596, -200, -250, "USB-C port"); call("#c2", t, 38.5, 41.75, 1206, 628, 190, 190, "Pair button"); }
  if (t > 42.4 && t < 47.4) call("#c1", t, 42.7, 45.1, curve(t, [42.8, 1035], [43.6, 1053], [44, 1056], [45, 1053]), curve(t, [42.8, 417], [43.6, 462], [44, 497], [45, 588]), 300, -230, "Fast flash = ready to pair");
  ring(t, 39.7, 41.7, 1166, 634, 112);
  // Payoff type
  const i = Math.floor((t - 115) / .2), big = $("#big"), bb = big.firstChild; let word = null;
  if (t >= 115 && t < 117) word = [court[i][1], 115 + i * .2, 236, ["#f4efe6", "#ff8a1f", "#4fc3ff"][i % 3]]; if (t >= 118.1 && t < 119.9) word = ["1 controller", 118.1, 300, "#f4efe6"]; if (t >= 117.35 && t < 118.1) word = ["30 players", 117.35, 340, "#f4efe6"];
  show(big, word ? 1 : 0); if (word) { bb.textContent = word[0]; bb.style.fontSize = word[2] + "px"; bb.style.color = word[3]; bb.style.textShadow = "0 0 60px #000b,8px 9px 0 #0b0a12"; bb.style.transform = `skew(-7deg) scale(${1.22 - .22 * out(t, word[1], word[1] + .16) + (t - word[1]) * .02})`; }
  const grid = $("#grid"); show(grid, t >= 117 && t < 118.1 ? 1 : 0); if (t >= 117 && t < 118.1) [...grid.children].forEach((d, j) => { const a = 117 + ((j * 7) % 30) * .011; d.style.transform = `scale(${pop(t, a, a + .2)})`; d.style.filter = `brightness(${t > 117.35 ? .55 : 1})`; });
  // Finish
  show($("#scrim"), $(".head").style.visibility === "visible" ? .85 : $("#key").style.visibility === "visible" ? 1 : 0); show($("#vig"), cut ? 1 : .35);
  const bars = 72 * (t < 47.5 ? 1 : t < 49.6 ? 1 - io(t, 48.8, 49.6) : t >= 60 && t < 65 ? 1 : t >= 127.5 ? 1 : 0); for (const b of [$("#b1"), $("#b2")]) b.style.height = (t < 10 && t >= 7.5 ? 0 : t >= 127.5 ? 0 : bars) + "px";
  const fl = flashes.reduce((m, [a, k]) => Math.max(m, t >= a ? Math.exp(-(t - a) * 13) * k : 0), 0); show($("#white"), fl * .8);
  show($("#black"), t < .9 ? 1 - lin(t, 0, .9) : t > 7.28 && t < 7.5 ? 1 : t > 82.3 && t < 82.5 ? .85 : lin(t, 136.4, 137.4));
  $("#grain").style.transform = `translate(${(Math.floor(t * 30) * 73) % 190}px,${(Math.floor(t * 30) * 131) % 190}px)`;
  await Promise.all(wait);
}
await document.fonts.load("900 40px Archivo"); await document.fonts.load("40px Tag");
await Promise.all([...document.querySelectorAll("#grid img")].map((i) => i.decode()));
window.film = { render, DURATION };
if (!new URLSearchParams(location.search).has("render")) { const audio = new Audio(W + "mix.wav"); document.body.append(audio); audio.controls = true; const loop = async () => { await render(audio.currentTime).catch(console.warn); requestAnimationFrame(loop); }; loop(); }
