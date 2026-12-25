// Player-controlled demo plays. The same policy runs in Node to search for clean takes and in the
// browser to replay the chosen one through the real renderer. Commands are ordinary slot input.
export const T = { TURBO: 1, SHOOT: 2, PASS: 4, TRICK: 8, LOB: 16, STANCE: 32 };
export const cast = ["turnstile", "laststop", "express", "antenna", "tilt", "pipa"];
export const rules = { target: 21, winByTwo: true, shotClock: 20, makeItTakeIt: false, lightsOut: true, houseRule: false, difficulty: 0, practice: false };
export function player(kind, v, R) {
  let t0 = -1, tick = 0, fired = -1, who = -1;
  const idle = { ...R.neutralCommand };
  const dims = R.courtDimensions;
  return {
    get start() { return t0; }, get fired() { return fired; }, get who() { return who; },
    next(s) {
      tick++;
      const me = s.slots[0].athlete, a = s.athletes[me], hoop = R.attackSign(0) * dims.hoopX;
      const c = { ...idle }, own = s.ball.mode === R.ballModes.Held && s.ball.owner === me && s.phase === R.matchPhases.Live;
      const go = (x, z, k = 1) => { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz) || 1; c.mx = (dx / d) * k * Math.min(1, d); c.mz = (dz / d) * k * Math.min(1, d); return d; };
      if (t0 < 0) {
        if (own && a.y === 0 && (v.star === undefined || me === v.star) && Math.abs(a.x - hoop) > 5) { t0 = tick; who = me; }
        else {
          if (s.phase === R.matchPhases.Live && s.ball.owner !== me) { go(s.ball.x, s.ball.z, 0.8); }
          // Hand off to the featured player.
          if (own && v.star !== undefined && me !== v.star && tick % 40 === 0) { const m = s.athletes[v.star]; const d = Math.hypot(m.x - a.x, m.z - a.z) || 1; c.ax = (m.x - a.x) / d; c.az = (m.z - a.z) / d; c.buttons = T.PASS; }
          return c;
        }
      }
      const t = tick - t0, near = Math.hypot(a.x - hoop, a.z);
      let man = null, gap = 99;
      for (let i = 3; i < 6; i++) { const d = Math.hypot(s.athletes[i].x - a.x, s.athletes[i].z - a.z); if (d < gap) (gap = d), (man = s.athletes[i]); }
      if (kind === "move") {
        const w = Math.floor(t / 34) % 2 ? 1 : -1;
        go(a.x + Math.sign(hoop - a.x) * 1.4, a.z + w * v.sway); if (near < 5) go(0, w * 5); c.buttons = t > 40 ? T.TURBO : 0;
      }
      if (kind === "trick") {
        go(hoop, v.lane); c.buttons = T.TURBO;
        if (fired < 0 && gap < v.gap && t > 24) fired = tick;
        if (fired >= 0) { const k = tick - fired; if (k < 5 || (v.twice && k > 24 && k < 29)) { c.buttons |= T.TRICK; const s2 = (k < 10 ? 1 : -1) * v.side; c.mx = 0.35 * Math.sign(hoop - a.x); c.mz = s2; } else go(hoop, 0); }
      }
      if (kind === "pass") {
        go(hoop, v.lane, 0.7); if (fired < 0 && t > v.wait) fired = tick;
        if (fired >= 0 && tick - fired < 5) c.buttons = v.lob ? T.LOB : T.PASS;
      }
      if (kind === "shoot") {
        const ang = v.ang; const d = go(hoop - Math.sign(hoop) * v.r * Math.cos(ang), v.r * Math.sin(ang)); c.buttons = d > 2 ? T.TURBO : 0;
        if (fired < 0 && d < 0.5) fired = tick;
        if (fired >= 0) { c.mx = c.mz = 0; c.buttons = tick - fired < v.hold ? T.SHOOT : 0; }
      }
      if (kind === "dunk") {
        go(hoop, v.lane * Math.min(1, near / 6)); c.buttons = T.TURBO;
        if (fired < 0 && near < v.r) fired = tick;
        if (fired >= 0 && tick - fired < v.hold) c.buttons |= T.SHOOT;
      }
      return c;
    },
  };
}
