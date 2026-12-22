// Shared identifiers, court dimensions, crews, perks and roster. See issues 011.

// Keep the ten rating keys in scouting card order so the editor, validation and stat bars iterate from shoot through power consistently.
const ratingKeys = ["shoot", "deep", "handle", "dish", "dunk", "speed", "lock", "swat", "glass", "power"];
const inputButtons = {
  TURBO: 1,
  SHOOT: 2,
  PASS: 4,
  TRICK: 8,
  LOB: 16,
  STANCE: 32,
  LIGHTS: 64,
  MATE1: 128,
  MATE2: 256,
  FAKE: 512,
  EMOTE: 1024,
  NEXT: 2048
};
const neutralCommand = Object.freeze({
  mx: 0,
  mz: 0,
  ax: 0,
  az: 0,
  buttons: 0
});
// Index the four fixed CPU choices from Rookie at 0 to Nightmare at 3 in the same order used by saved rules.
const difficultyNames = ["Rookie", "Regular", "Ringer", "Nightmare"];
// Allow adaptive play down to −0.5, half a level below Rookie, when restoring progress, adjusting the level and interpolating CPU settings.
const minimumDifficulty = -.5;
var athleteActions = (value => {
  value[value.None = 0] = "None";
  value[value.Trick = 1] = "Trick";
  value[value.Shot = 2] = "Shot";
  value[value.Layup = 3] = "Layup";
  value[value.Dunk = 4] = "Dunk";
  value[value.Oop = 5] = "Oop";
  value[value.Pass = 6] = "Pass";
  value[value.Catch = 7] = "Catch";
  value[value.Pump = 8] = "Pump";
  value[value.Steal = 9] = "Steal";
  value[value.Shove = 10] = "Shove";
  value[value.Block = 11] = "Block";
  value[value.Pickup = 12] = "Pickup";
  value[value.Land = 13] = "Land";
  value[value.Stumble = 14] = "Stumble";
  value[value.Ankles = 15] = "Ankles";
  value[value.Knocked = 16] = "Knocked";
  value[value.Fumble = 17] = "Fumble";
  value[value.Stuffed = 18] = "Stuffed";
  value[value.Dive = 19] = "Dive";
  value[value.Emote = 20] = "Emote";
  return value;
})(athleteActions || {});
var ballModes = (value => {
  value[value.Held = 0] = "Held";
  value[value.Pass = 1] = "Pass";
  value[value.Shot = 2] = "Shot";
  value[value.Loose = 3] = "Loose";
  value[value.Scored = 4] = "Scored";
  value[value.Dead = 5] = "Dead";
  return value;
})(ballModes || {});
var matchPhases = (value => {
  value[value.Intro = 0] = "Intro";
  value[value.TipOff = 1] = "TipOff";
  value[value.Live = 2] = "Live";
  value[value.Scored = 3] = "Scored";
  value[value.Inbound = 4] = "Inbound";
  value[value.GameOver = 5] = "GameOver";
  return value;
})(matchPhases || {});
const aiMemoryLength = 16;
const ticksPerSecond = 60;
const tickSeconds = 1 / ticksPerSecond;
const gravityMetersPerSecondSquared = 9.81;
// Use three consecutive roster positions per team as the stride for team offsets and the wraparound limit for slot assignment.
const teamSize = 3;
// Require two complete teams of three athletes even when fewer than six people play.
const athleteCount = teamSize * 2;
// Cap the total number of human assignments at six across both teams.
const maximumSlots = 6;
// Share court measurements in metres across venues, with length along x, width along z and rim and backboard heights along y.
const courtDimensions = {
  halfLength: 12.4,
  halfWidth: 7,
  hoopX: 11.1,
  rimY: 3.05,
  rimR: .235,
  rimTube: .018,
  boardX: 11.5,
  boardHalfW: .92,
  boardY0: 2.9,
  boardY1: 4,
  boardThickness: .05,
  arcR: 6.2,
  keyHalfW: 2.2,
  keyLength: 5.4,
  ftR: 1.7,
  centerR: 1.7,
  boundX: 13.9,
  boundZ: 8.4,
  fenceH: 4.2
};
const ballRadius = .125;
// Supply the hot and cold light colors used for team 0 and team 1 respectively in the derived palettes.
const teamLights = {
  hot: "#ff8a1f",
  cold: "#4fc3ff"
};
// Label teams 0 and 1 as ORANGE and BLUE by default so the draft can substitute YELLOW for ORANGE in colorblind mode.
const teamNames = ["ORANGE", "BLUE"];
// Return +1 only for team 0 and -1 otherwise to orient each side toward its attacking hoop on the x axis.
const attackSign = team => team === 0 ? 1 : -1;
// Return team 0 for indices below the team size and team 1 otherwise, leaving bounds checks to the caller.
const teamOf = athleteId => athleteId < teamSize ? 0 : 1;
const matchConstants = Object.freeze(Object.defineProperty({
  __proto__: null,
  ATHLETES: athleteCount,
  BALL_R: ballRadius,
  COURT: courtDimensions,
  DT: tickSeconds,
  GRAVITY: gravityMetersPerSecondSquared,
  MAX_SLOTS: maximumSlots,
  TEAM_LIGHT: teamLights,
  TEAM_NAME: teamNames,
  TEAM_SIZE: teamSize,
  TICK_RATE: ticksPerSecond,
  attackSign,
  teamOf
}, Symbol.toStringTag, {
  value: "Module"
}));

export { aiMemoryLength, athleteActions, athleteCount, attackSign, ballModes, ballRadius, courtDimensions, difficultyNames, gravityMetersPerSecondSquared, inputButtons, matchConstants, matchPhases, maximumSlots, minimumDifficulty, neutralCommand, ratingKeys, teamLights, teamNames, teamOf, teamSize, tickSeconds, ticksPerSecond }
