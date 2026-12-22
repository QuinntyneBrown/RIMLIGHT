// Shared identifiers, court dimensions, crews, perks and roster. See issues 011.

const pi = Math.PI;
const fullTurn = Math.PI * 2;
const clamp = (number, min, max) => number < min ? min : number > max ? max : number;
const saturate = fraction => fraction < 0 ? 0 : fraction > 1 ? 1 : fraction;
const lerp = (start, finish, amount) => start + (finish - start) * amount;
const inverseLerp = (lower, upper, sample) => lower === upper ? 0 : saturate((sample - lower) / (upper - lower));
const smoothstep = (lower, upper, sample) => {
  const amount = inverseLerp(lower, upper, sample);
  return amount * amount * (3 - 2 * amount);
};
const lengthXZ = (x, z) => Math.sqrt(x * x + z * z);
const wrapAngle = radians => {
  radians = (radians + pi) % fullTurn;
  if (radians <= 0) {
    radians += fullTurn;
  }
  return radians - pi;
};
const angleDelta = (from, to) => wrapAngle(to - from);
const lerpAngle = (from, to, amount) => from + angleDelta(from, to) * amount;
const yawFromDirection = (x, z) => Math.atan2(x, z);
const damp = (current, target, response, dt) => lerp(target, current, Math.exp(-response * dt));
// Advance rng by 1831565813 modulo 2^32, mix a copy with shifts and Math.imul, then divide the unsigned result by 2^32 for a draw in [0, 1).
function randomUnit(state) {
  state.rng = state.rng + 1831565813 >>> 0;
  let bits = state.rng;
  bits = Math.imul(bits ^ bits >>> 15, bits | 1);
  bits ^= bits + Math.imul(bits ^ bits >>> 7, bits | 61);
  return ((bits ^ bits >>> 14) >>> 0) / 4294967296;
}
const randomRange = (state, min, max) => min + (max - min) * randomUnit(state);
const randomIndex = (state, count) => Math.floor(randomUnit(state) * count);
const chance = (state, probability) => randomUnit(state) < probability;
const bellCurve = state => {
  const sum = randomUnit(state) + randomUnit(state) + randomUnit(state) + randomUnit(state) + randomUnit(state) + randomUnit(state);
  return clamp((sum - 3) * 1.4142, -3, 3);
};
function hashText(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export { angleDelta, bellCurve, chance, clamp, damp, hashText, lengthXZ, lerp, lerpAngle, randomIndex, randomRange, randomUnit, saturate, smoothstep, wrapAngle, yawFromDirection }
