// A clean, simulated Mac desktop. Contains no real devices, names or files.
const css = `
.mac{position:absolute;width:1512px;height:945px;overflow:hidden;font:13px -apple-system,"SF Pro Text",sans-serif;color:#f2f2f4;letter-spacing:0;
 background:radial-gradient(70% 90% at 12% 105%,#ff5a0a 0,#b32a06 22%,transparent 60%),radial-gradient(70% 95% at 92% -6%,#2aa0ff 0,#0b49a8 24%,transparent 62%),#0b0a14}
.mac:before{content:"";position:absolute;left:466px;top:182px;width:580px;height:580px;border-radius:50%;border:15px solid #fff2dc;box-shadow:0 0 70px #ff8a1f,0 0 220px #ff5a0aaa,inset 0 0 70px #4fc3ffaa}
.mb{position:absolute;inset:0 0 auto;height:33px;background:#0009;backdrop-filter:blur(30px);display:flex;align-items:center;gap:22px;padding:0 20px;font-weight:500;z-index:9}
.mb b{font-weight:700}.mb i{font:19px -apple-system;margin:-3px 0 0}.mb s{flex:1}
.mb i.on{background:#fff3;border-radius:6px;padding:1px 9px;margin:-3px -9px 0}
.dd{position:absolute;left:14px;top:37px;width:246px;padding:6px;border-radius:12px;background:#2b2a33ee;box-shadow:0 0 0 1px #ffffff2e,0 24px 60px #000a;z-index:8;transform-origin:20px 0}
.dd p{margin:0;padding:5px 11px;border-radius:7px;display:flex;justify-content:space-between}.dd p.on{background:#1378ff}.dd hr{border:0;border-top:1px solid #ffffff24;margin:5px 11px}
.win{position:absolute;border-radius:18px;background:#201f27;box-shadow:0 0 0 1px #ffffff30,0 50px 120px #000c;overflow:hidden}
.tl{position:absolute;left:19px;top:19px;display:flex;gap:9px;z-index:3}.tl u{width:13px;height:13px;border-radius:50%;background:#ff5f57}.tl u:nth-child(2){background:#febc2e}.tl u:nth-child(3){background:#28c840}
.set{left:326px;top:96px;width:860px;height:740px}
.side{box-sizing:border-box;position:absolute;inset:0 auto 0 0;width:238px;background:#2b2a34;border-right:1px solid #ffffff14;padding:54px 10px 0}
.side .q{height:28px;border-radius:8px;background:#ffffff14;color:#ffffff80;padding:6px 11px;box-sizing:border-box;margin:0 4px 14px}
.side p{margin:0;padding:6px 9px;border-radius:9px;display:flex;align-items:center;gap:9px;font-weight:500}.side p.on{background:#1378ff}
.side p u{width:22px;height:22px;border-radius:6px;background:#777;display:grid;place-items:center;text-decoration:none}.side svg,.dev svg{display:block}
.pane{position:absolute;left:239px;right:0;top:0;bottom:0;padding:20px 24px}.pane h4{font-size:16px;margin:0 0 20px}
.card{border-radius:12px;background:#ffffff0d;box-shadow:0 0 0 1px #ffffff0f;padding:13px 15px;margin-bottom:20px}
.row{display:flex;align-items:center;justify-content:space-between}.tog{width:40px;height:23px;border-radius:20px;background:#1378ff;position:relative}.tog:after{content:"";position:absolute;right:2px;top:2px;width:19px;height:19px;border-radius:50%;background:#fff}
.pane small{display:block;color:#ffffff8c;font-size:12px;margin-top:8px}.pane h5{font-size:13px;margin:0 0 9px 3px}
.dev{height:46px;display:flex;align-items:center;gap:12px;font-weight:500;font-size:14px}.dev em{font-style:normal;color:#ffffff8c;font-size:12px;display:block;font-weight:400}
.dev s{flex:1}.btn{padding:5px 14px;border-radius:14px;background:#ffffff26;font-size:13px;font-weight:500}.btn.dn{background:#1378ff}
.dock{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);display:flex;gap:11px;padding:9px 12px;border-radius:24px;background:#ffffff26;box-shadow:0 0 0 1px #ffffff2b}
.dock u{width:50px;height:50px;border-radius:13px;display:grid;place-items:center;text-decoration:none;font:600 22px ui-monospace,Menlo;box-shadow:0 5px 12px #0006}
.term{left:206px;top:130px;width:1100px;height:640px;background:#0d0c14f7;font:21px/1.62 ui-monospace,"SF Mono",Menlo,monospace}
.term .bar{height:50px;background:#25242e;text-align:center;font:600 14px/50px -apple-system,sans-serif;color:#ffffffa0}.term pre{margin:22px 30px;font:inherit;white-space:pre-wrap}
.term .p{color:#ff8a1f}.term .g{color:#c8ff3d}.term .d{color:#ffffff78}.term .c{color:#4fc3ff}.caret{display:inline-block;width:12px;height:25px;background:#f4efe6;vertical-align:-5px}
.chr{left:96px;top:58px;width:1320px;height:852px;background:#2a2932}.tab{position:absolute;left:104px;top:10px;width:250px;height:42px;border-radius:12px 12px 0 0;background:#3d3b47;padding:12px 16px;box-sizing:border-box;font-weight:500;font-size:13.5px}
.url{position:absolute;left:0;right:0;top:52px;height:48px;background:#3d3b47}.url p{position:absolute;left:120px;right:60px;top:7px;height:34px;margin:0;border-radius:18px;background:#22212a;font-size:16px;line-height:34px;padding:0 18px;box-sizing:border-box}
.chr .pg{position:absolute;left:0;top:100px;width:1320px;height:752px;background:#0b0a12;object-fit:cover}
.cur{position:absolute;z-index:20;width:26px;left:0;top:0;filter:drop-shadow(0 2px 4px #000a)}
`;
const pad = (s = 26) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="#fff"><path d="M7 6h10c3 0 4.600 5 5 9 .3 3-2.600 4.200-4.400 2L15.600 15H8.400l-2 2C4.600 19.200 1.700 18 2 15c.4-4 2-9 5-9Z"/><g fill="#2b2a34"><circle cx="8" cy="10.500" r="1.700"/><circle cx="16.200" cy="10.500" r="1.700"/></g></svg>`;
const bt = `<svg width="14" height="16" viewBox="0 0 14 16" fill="none" stroke="#fff" stroke-width="1.500"><path d="M2.500 4.500l8.500 7L7 15V1l4 3.500-8.500 7"/></svg>`;
export function macDesktop() {
  if (!document.getElementById("mac-css")) document.head.insertAdjacentHTML("beforeend", `<style id="mac-css">${css}</style>`);
  const el = document.createElement("div");
  el.className = "mac";
  el.innerHTML = `<div class="mb"><i>&#xF8FF;</i><b class="app">Finder</b><span>File</span><span>Edit</span><span>View</span><span>Window</span><span>Help</span><s></s>${bt}<span>Fri 9:41 PM</span></div>
  <div class="dd"><p>About This Mac</p><hr><p class="ss">System Settings…</p><p>App Store…</p><hr><p>Recent Items<span>›</span></p><hr><p>Force Quit…</p><hr><p>Sleep</p><p>Restart…</p><p>Shut Down…</p><hr><p>Lock Screen</p></div>
  <div class="win set"><div class="tl"><u></u><u></u><u></u></div><div class="side"><div class="q">Search</div>
  ${[["Wi-Fi", "#1378ff"], ["Bluetooth", "#1378ff"], ["Network", "#1378ff"], ["Battery", "#30b956"], ["General", "#7b7b85"], ["Accessibility", "#1378ff"], ["Appearance", "#111"], ["Desktop & Dock", "#111"], ["Displays", "#1378ff"], ["Sound", "#f0386b"], ["Notifications", "#ef4444"], ["Focus", "#5b56d6"]].map(([n, c]) => `<p class="${n === "Bluetooth" ? "bt" : ""}"><u style="background:${c}">${n === "Bluetooth" ? bt : ""}</u>${n}</p>`).join("")}</div>
  <div class="pane gen"><h4>General</h4><div class="card"><div class="dev">About</div><div class="dev">Software Update</div><div class="dev">Storage</div><div class="dev">Date & Time</div><div class="dev">Sharing</div></div></div>
  <div class="pane blue" style="background:#201f27"><h4>Bluetooth</h4><div class="card"><div class="row"><b>Bluetooth</b><div class="tog"></div></div><small>This Mac is discoverable as “MacBook Pro” while Bluetooth Settings is open.</small></div>
  <h5 class="lab">Nearby Devices</h5><div class="card" style="padding:5px 15px"><div class="dev x">${pad()}<span>Xbox Wireless Controller<em class="st"></em></span><s></s><span class="btn">Connect</span></div></div></div></div>
  <div class="win term"><div class="tl"><u></u><u></u><u></u></div><div class="bar">RIMLIGHT — zsh</div><pre></pre></div>
  <div class="win chr"><div class="tl"><u></u><u></u><u></u></div><div class="tab">RIMLIGHT</div><div class="url"><p></p></div><img class="pg"></div>
  <div class="dock"><u style="background:#1d9bf6">☻</u><u style="background:#fff;color:#1a73e8">◉</u><u style="background:#111">›_</u><u style="background:#7b7b85">⚙︎</u></div>
  <svg class="cur" viewBox="0 0 26 34"><path d="M2 1v26l6.500-6 4.200 10 5-2.200-4.300-9.600H22z" fill="#000" stroke="#fff" stroke-width="2"/></svg>`;
  const q = (s) => el.querySelector(s);
  const vis = (e, v) => ((e.style.opacity = v), (e.style.visibility = v > 0.004 ? "visible" : "hidden"));
  // Every property is a pure function of state, so a frame can be rendered in any order.
  el.set = (s) => {
    q(".mb i").className = s.menu > 0.01 ? "on" : "";
    q(".app").textContent = s.app ?? "Finder";
    vis(q(".dd"), s.menu ?? 0); q(".dd").style.transform = `scale(${0.96 + 0.04 * (s.menu ?? 0)})`;
    q(".ss").className = "ss" + (s.menuHover ? " on" : "");
    const w = (sel, v = 0) => { vis(q(sel), v); q(sel).style.transform = `scale(${0.9 + 0.1 * v}) translateY(${(1 - v) * 40}px)`; };
    w(".set", s.settings); w(".term", s.term); w(".chr", s.chrome);
    vis(q(".blue"), s.blue ? 1 : 0); vis(q(".gen"), s.blue ? 0 : 1);
    q(".bt").className = "bt" + (s.blue || s.btHover ? " on" : "");
    vis(q(".x"), s.found ?? 0); vis(q(".lab"), s.found ?? 0);
    q(".lab").textContent = s.connected ? "My Devices" : "Nearby Devices";
    q(".st").textContent = s.connected ? "Connected" : s.connecting ? "Connecting…" : "Not Connected";
    q(".st").style.color = s.connected ? "#c8ff3d" : "";
    vis(q(".btn"), s.connected || s.connecting ? 0 : s.devHover ?? 0); q(".btn").className = "btn" + (s.press ? " dn" : "");
    vis(q(".x").parentNode, s.found ?? 0); q(".x").parentNode.style.background = s.devHover ? "#ffffff1c" : "";
    if (s.termHTML !== undefined) q(".term pre").innerHTML = s.termHTML;
    q(".url p").textContent = s.url ?? "";
    if (s.page && q(".pg").getAttribute("src") !== s.page) q(".pg").src = s.page;
    vis(q(".pg"), s.page ? 1 : 0);
    vis(q(".cur"), s.cur ? 1 : 0);
    if (s.cur) q(".cur").style.transform = `translate(${s.cur[0]}px,${s.cur[1]}px) scale(${s.click ? 0.84 : 1})`;
  };
  el.q = q;
  return el;
}
