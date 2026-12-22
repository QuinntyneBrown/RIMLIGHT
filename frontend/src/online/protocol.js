// Compatibility checks, errors, timing and message validation. See issues 110.

import { hashText } from '../match/math.js'
import { perks, roster } from '../catalog/roster.js'
import { courts } from '../catalog/courts.js'
import { aiMemoryLength, athleteCount, matchConstants, maximumSlots, minimumDifficulty } from '../catalog/rules.js'
import { actionTables, alleyOops, blocks, dunks, emotes, jumpShots, layups, passes, tricks } from '../catalog/moves.js'
import { matchTuning } from '../match/attributes.js'
import { validateMatchConfig } from '../match/config.js'
import { validateAthlete } from '../catalog/validation.js'
import { hasAthlete, hasCourt } from '../catalog/lookups.js'

class ProtocolController1 extends Error {
  constructor(why, second) {
    super(second);
    this.why = why;
  }
}
function protocolHelper1(x, y, callback, callback2) {
  return new Promise((callback3, callback4) => {
    const callback5 = callback(y, () => {
      try {
        callback3(callback2());
      } catch (error) {
        callback4(error);
      }
    });
    x.then(value => {
      callback5();
      callback3(value);
    }, value => {
      callback5();
      callback4(value);
    });
  });
}
const protocolHelper2 = (first, second) => {
  const value = setTimeout(second, first);
  return () => clearTimeout(value);
};
const protocolHelper3 = (first, second) => typeof second == "number" ? Number(second.toPrecision(10)) : second && typeof second == "object" && !Array.isArray(second) ? Object.fromEntries(Object.entries(second).sort(([right], [right2]) => right < right2 ? -1 : 1)) : second;
// Compute the 32-bit hello data value for protocol version 4 by hashing selected athlete fields, court modifiers, sorted perk values and simulation tables with object keys sorted and numbers rounded to ten significant digits.
const roomGameDataHash = hashText(JSON.stringify([roster.map(record => [record.id, record.stats, record.perk, record.hand, record.release, record.sigTrick, record.sigDunk, record.taunt, record.body]), courts.map(record => [record.id, record.mods]), Object.entries(perks).map(([item, item2]) => [item, item2.v, item2.v2, item2.v3]).sort(), {
  ...matchConstants
}, {
  ...actionTables
}, {
  ...matchTuning
}], protocolHelper3));
const protocolObject1 = new Map(roster.map(record => [record.id, record]));
// Look up built-ins first, then check only own properties of the room's custom roster and return null for an unknown ID.
function resolveRoomAthlete(athleteId, customsById) {
  return protocolObject1.get(athleteId) ?? (Object.hasOwn(customsById, athleteId) ? customsById[athleteId] : null);
}
// Resolve athlete IDs in start order and return null on the first missing definition before passing the lineup and slots to the shared match builder.
function buildRoomMatchConfig(matchStart, customsById) {
  const athletes = [];
  for (const athlete of matchStart.athletes) {
    const roomAthlete = resolveRoomAthlete(athlete, customsById);
    if (!roomAthlete) {
      return null;
    }
    athletes.push(roomAthlete);
  }
  return validateMatchConfig({
    seed: matchStart.seed,
    court: matchStart.court,
    rules: matchStart.rules,
    athletes,
    slots: matchStart.slots
  });
}
// Check athlete, stat, slot and AI dimensions, finite sums, position bounds of ±60, action and variant ranges, slot assignments, phase, ball mode and owner before accepting decoded state.
function isValidSnapshotState(state, config) {
  if (state.athletes.length !== athleteCount || state.slots.length !== config.slots.length || state.stats.length !== athleteCount) {
    return false;
  }
  const variantCountsByAction = [1, tricks.length, jumpShots.length, layups.length, dunks.length, alleyOops.length, passes.length];
  for (const athlete of state.athletes) {
    const value = athlete.x + athlete.y + athlete.z + athlete.vx + athlete.vy + athlete.vz + athlete.yaw + athlete.actT + athlete.dribble + athlete.turbo;
    if (!Number.isFinite(value) || Math.abs(athlete.x) > 60 || Math.abs(athlete.z) > 60 || Math.abs(athlete.y) > 60 || athlete.act < 0 || athlete.act > 20 || athlete.actVar < 0) {
      return false;
    }
    const value2 = athlete.act < variantCountsByAction.length ? variantCountsByAction[athlete.act] : athlete.act === 11 ? blocks.length : athlete.act === 20 ? emotes.length : 1 / 0;
    if (athlete.act > 0 && athlete.actVar >= value2 || athlete.ai.length !== aiMemoryLength || athlete.slot >= state.slots.length) {
      return false;
    }
  }
  const ball = state.ball;
  if (!Number.isFinite(ball.x + ball.y + ball.z + ball.vx + ball.vy + ball.vz + ball.t) || Math.abs(ball.x) > 60 || Math.abs(ball.y) > 60 || Math.abs(ball.z) > 60 || ball.owner < -1 || ball.owner >= athleteCount || ball.mode < 0 || ball.mode > 5 || state.phase < 0 || state.phase > 5) {
    return false;
  }
  for (const slot of state.slots) {
    if (slot.athlete < 0 || slot.athlete >= athleteCount) {
      return false;
    }
  }
  return Number.isFinite(state.time + state.score[0] + state.score[1] + state.volt[0] + state.volt[1] + state.charge[0] + state.charge[1] + state.slow);
}
// Start full, refill up to the burst capacity using nonnegative elapsed milliseconds and deduct the requested cost only when enough tokens are available.
class RoomTokenBucket {
  constructor(tokensPerSecond, capacity, nowMs) {
    this.perSec = tokensPerSecond;
    this.burst = capacity;
    this.level = capacity;
    this.at = nowMs;
  }
  level;
  at;
  take(nowMs, cost = 1) {
    this.level = Math.min(this.burst, this.level + Math.max(0, nowMs - this.at) / 1e3 * this.perSec);
    this.at = nowMs;
    if (this.level < cost) {
      return false;
    }
    this.level -= cost;
    return true;
  }
}
// Read up to eight times the limit in UTF-16 units, normalize to NFC, replace Unicode C, Zl and Zp characters with spaces, cap consecutive marks at two, collapse whitespace and trim to the code point limit.
function normalizeRoomText(input, maxCodePoints) {
  if (typeof input != "string") {
    return "";
  }
  const normalizedText = input.slice(0, maxCodePoints * 8).normalize("NFC").replace(/[\p{C}\p{Zl}\p{Zp}]/gu, " ").replace(/(\p{M}{2})\p{M}+/gu, "$1").replace(/\s+/g, " ").trim();
  if (normalizedText.length <= maxCodePoints) {
    return normalizedText;
  }
  return [...normalizedText].slice(0, maxCodePoints).join("").trim();
}
const protocolHelper4 = value => typeof value == "object" && value !== null && !Array.isArray(value);
const protocolHelper5 = (x, y, z) => typeof x == "number" && Number.isInteger(x) && x >= y && x <= z;
const protocolLimit1 = 4;
const protocolText1 = "PLAYER 1";
// Limit rooms to 16 clients, four local players per client and 40 chat entries while setting text and frame size limits and a 60,000 ms reconnection window.
const roomLimits = {
  clients: 16,
  localPlayers: 4,
  name: 14,
  chat: 140,
  chatLog: 40,
  json: 12e3,
  frame: 1024,
  resumeMs: 6e4
};
const protocolText2 = "CDFGHJKLMNPQRTVWXZ3479";
const protocolLimit2 = 4;
// Uppercase the input and strip whitespace and hyphens, returning null unless exactly four characters from CDFGHJKLMNPQRTVWXZ3479 remain.
function normalizeRoomCode(rawCode) {
  const code = rawCode.toUpperCase().replace(/[\s-]/g, "");
  if (code.length !== protocolLimit2) {
    return null;
  }
  for (const item of code) {
    if (!protocolText2.includes(item)) {
      return null;
    }
  }
  return code;
}
const protocolHelper6 = (values, second = 64) => typeof values == "string" && values.length <= second && /^[a-z0-9][\w.:-]*$/i.test(values);
const protocolHelper7 = value => typeof value == "string" && /^[0-9a-f]{64}$/.test(value);
const protocolHelper8 = value => typeof value == "boolean";
const protocolHelper9 = value => typeof value == "number" && Number.isFinite(value) && value >= 0 && value < 1e6;
// Require a target of 11, 15 or 21, boolean switches, numeric difficulty from -0.5 through 3 and an integer shot clock of 0 or 8 through 60 seconds, then force practice off.
function parseRoomRules(input) {
  if (!protocolHelper4(input)) {
    return null;
  }
  const {
    target: targetScore,
    winByTwo,
    shotClock: shotClockSeconds,
    makeItTakeIt,
    lightsOut,
    houseRule: houseRule2,
    difficulty
  } = input;
  if (targetScore !== 11 && targetScore !== 15 && targetScore !== 21 || !protocolHelper8(winByTwo) || !protocolHelper8(makeItTakeIt) || !protocolHelper8(lightsOut) || !protocolHelper8(houseRule2) || typeof difficulty != "number" || !(difficulty >= minimumDifficulty && difficulty <= 3) || !protocolHelper5(shotClockSeconds, 0, 60) || shotClockSeconds > 0 && shotClockSeconds < 8) {
    return null;
  }
  return {
    target: targetScore,
    winByTwo,
    shotClock: shotClockSeconds,
    makeItTakeIt,
    lightsOut,
    houseRule: houseRule2,
    difficulty,
    practice: false
  };
}
// Rebuild actions with nonempty names or chat capped at 14 or 140 code points respectively, seats 0–5, players 0–3 and matching custom definitions where supplied, leaving permissions and contested picks to the host.
function parseRoomAction(action) {
  if (!protocolHelper4(action)) {
    return null;
  }
  switch (action.t) {
    case "name":
      {
        const name = normalizeRoomText(action.name, roomLimits.name);
        if (name) {
          return {
            t: "name",
            name
          };
        }
        return null;
      }
    case "sit":
      if (protocolHelper5(action.seat, 0, athleteCount - 1) && protocolHelper5(action.player, 0, roomLimits.localPlayers - 1)) {
        return {
          t: "sit",
          seat: action.seat,
          player: action.player
        };
      }
      return null;
    case "stand":
      if (protocolHelper5(action.player, 0, roomLimits.localPlayers - 1)) {
        return {
          t: "stand",
          player: action.player
        };
      }
      return null;
    case "athlete":
      {
        if (!protocolHelper5(action.seat, 0, athleteCount - 1) || !protocolHelper6(action.id)) {
          return null;
        }
        if (action.custom === undefined) {
          return {
            t: "athlete",
            seat: action.seat,
            id: action.id
          };
        }
        const value = validateAthlete(action.custom);
        if (value.ok && value.def.id === action.id && !hasAthlete(action.id)) {
          return {
            t: "athlete",
            seat: action.seat,
            id: action.id,
            custom: value.def
          };
        }
        return null;
      }
    case "ready":
      if (protocolHelper8(action.ready)) {
        return {
          t: "ready",
          ready: action.ready
        };
      }
      return null;
    case "court":
      if (action.id === "random" || hasCourt(action.id)) {
        return {
          t: "court",
          id: action.id
        };
      }
      return null;
    case "rules":
      {
        const rules = parseRoomRules(action.rules);
        if (rules) {
          return {
            t: "rules",
            rules
          };
        }
        return null;
      }
    case "public":
      if (protocolHelper8(action.on)) {
        return {
          t: "public",
          on: action.on
        };
      }
      return null;
    case "chat":
      {
        const text = normalizeRoomText(action.text, roomLimits.chat);
        if (text) {
          return {
            t: "chat",
            text
          };
        }
        return null;
      }
    case "kick":
      if (protocolHelper6(action.peer)) {
        return {
          t: "kick",
          peer: action.peer
        };
      }
      return null;
    case "cpu":
      if (protocolHelper5(action.seat, 0, athleteCount - 1) && protocolHelper8(action.on)) {
        return {
          t: "cpu",
          seat: action.seat,
          on: action.on
        };
      }
      return null;
    case "start":
      return {
        t: "start"
      };
    case "mix":
      return {
        t: "mix"
      };
    case "rematch":
      return {
        t: "rematch"
      };
    case "toLobby":
      return {
        t: "toLobby"
      };
    default:
      return null;
  }
}
function protocolHelper10(value) {
  if (protocolHelper4(value)) {
    if (value.kind === "create") {
      return {
        kind: "create",
        isPublic: value.isPublic === true
      };
    }
    if (value.kind === "join" && typeof value.code == "string" && value.code.length <= 16) {
      return {
        kind: "join",
        code: value.code
      };
    }
    if (value.kind === "quick") {
      return {
        kind: "quick"
      };
    }
  }
}
// Check the version and data ranges and the 64-digit lowercase hex key, default an empty name to PLAYER and retain valid optional resume and want fields without normalizing the join code.
function parseRoomHello(input) {
  if (!protocolHelper5(input.v, 0, 1e9) || !protocolHelper5(input.data, 0, 4294967295) || !protocolHelper7(input.key)) {
    return null;
  }
  const hello = {
    t: "hello",
    v: input.v,
    data: input.data,
    key: input.key,
    name: normalizeRoomText(input.name, roomLimits.name) || "PLAYER"
  };
  if (protocolHelper6(input.resume)) {
    hello.resume = input.resume;
  }
  const entryRequest = protocolHelper10(input.want);
  if (entryRequest) {
    hello.want = entryRequest;
  }
  return hello;
}
// Read JSON text or an object and return a validated hello, act, pong, bye or list message, rejecting malformed or unknown messages with null.
function parseRoomClientMessage(input) {
  const message = protocolHelper11(input);
  if (!protocolHelper4(message)) {
    return null;
  }
  switch (message.t) {
    case "hello":
      return parseRoomHello(message);
    case "act":
      {
        const roomAction = parseRoomAction(message.a);
        if (roomAction) {
          return {
            t: "act",
            a: roomAction
          };
        }
        return null;
      }
    case "pong":
      if (protocolHelper5(message.n, 0, 4294967295)) {
        return {
          t: "pong",
          n: message.n
        };
      }
      return null;
    case "bye":
      return {
        t: "bye"
      };
    case "list":
      return {
        t: "list"
      };
    default:
      return null;
  }
}
function protocolHelper11(values) {
  if (typeof values != "string") {
    return values;
  }
  if (values.length > 2e5) {
    return null;
  }
  try {
    return JSON.parse(values);
  } catch {
    return null;
  }
}
const protocolObject2 = new Set(["lobby", "starting", "match", "results"]);
const protocolObject3 = new Set(["version", "full", "missing", "kicked", "closed", "replaced", "flood", "refused"]);
function protocolHelper12(entry, index) {
  if (!protocolHelper4(entry) || entry.index !== index || entry.kind !== "open" && entry.kind !== "human" && entry.kind !== "cpu" || !protocolHelper6(entry.athlete) || !protocolHelper8(entry.ready) || !protocolHelper5(entry.player, 0, roomLimits.localPlayers - 1) || !protocolHelper9(entry.ping) || entry.peer !== null && !protocolHelper6(entry.peer)) {
    return null;
  }
  return {
    team: index < athleteCount / 2 ? 0 : 1,
    index,
    kind: entry.kind,
    peer: entry.peer,
    player: entry.player,
    name: normalizeRoomText(entry.name, roomLimits.name + 4),
    athlete: entry.athlete,
    ready: entry.ready,
    ping: entry.ping,
    away: entry.away === true
  };
}
function protocolHelper13(record) {
  if (!protocolHelper4(record) || !protocolHelper5(record.id, 0, 1e9) || typeof record.from != "string" || record.from.length > 48) {
    return null;
  }
  const record2 = {
    id: record.id,
    from: record.from,
    name: normalizeRoomText(record.name, roomLimits.name + 4),
    text: normalizeRoomText(record.text, roomLimits.chat + 60)
  };
  if (record.system === true) {
    record2.system = true;
  }
  return record2;
}
function protocolHelper14(values, y, callback) {
  if (!Array.isArray(values) || values.length > y) {
    return null;
  }
  const items = [];
  for (let index = 0; index < values.length; index++) {
    const value = callback(values[index], index);
    if (value === null) {
      return null;
    }
    items.push(value);
  }
  return items;
}
function protocolHelper15(value) {
  if (!protocolHelper4(value) || Object.keys(value).length > 12) {
    return null;
  }
  const options2 = {};
  for (const [item, item2] of Object.entries(value)) {
    const value2 = validateAthlete(item2);
    if (!value2.ok || value2.def.id !== item || hasAthlete(item)) {
      return null;
    }
    options2[item] = value2.def;
  }
  return options2;
}
// Copy only recognized, defined fields into a fresh patch and reject the entire patch if any fails validation, requiring all six seats in index order whenever seats are supplied.
function parseLobbyPatch(input) {
  if (!protocolHelper4(input)) {
    return null;
  }
  const patch = {};
  const hasField = value4 => input[value4] !== undefined;
  if (hasField("code")) {
    if (!protocolHelper6(input.code, 8)) {
      return null;
    }
    patch.code = input.code;
  }
  if (hasField("phase")) {
    if (typeof input.phase != "string" || !protocolObject2.has(input.phase)) {
      return null;
    }
    patch.phase = input.phase;
  }
  if (hasField("isPublic")) {
    if (!protocolHelper8(input.isPublic)) {
      return null;
    }
    patch.isPublic = input.isPublic;
  }
  if (hasField("hostId")) {
    if (!protocolHelper6(input.hostId)) {
      return null;
    }
    patch.hostId = input.hostId;
  }
  if (hasField("seats")) {
    const values = protocolHelper14(input.seats, athleteCount, protocolHelper12);
    if (!values || values.length !== athleteCount) {
      return null;
    }
    patch.seats = values;
  }
  if (hasField("watchers")) {
    const value = protocolHelper14(input.watchers, roomLimits.clients, record => protocolHelper4(record) && protocolHelper6(record.id) ? {
      id: record.id,
      name: normalizeRoomText(record.name, roomLimits.name + 4)
    } : null);
    if (!value) {
      return null;
    }
    patch.watchers = value;
  }
  if (hasField("court")) {
    if (input.court !== "random" && !hasCourt(input.court)) {
      return null;
    }
    patch.court = input.court;
  }
  if (hasField("nextCourt")) {
    if (input.nextCourt !== null && !hasCourt(input.nextCourt)) {
      return null;
    }
    patch.nextCourt = input.nextCourt;
  }
  if (hasField("rules")) {
    const roomRules = parseRoomRules(input.rules);
    if (!roomRules) {
      return null;
    }
    patch.rules = roomRules;
  }
  if (hasField("countdown")) {
    if (!protocolHelper5(input.countdown, 0, 60)) {
      return null;
    }
    patch.countdown = input.countdown;
  }
  if (hasField("chat")) {
    const value2 = protocolHelper14(input.chat, roomLimits.chatLog, protocolHelper13);
    if (!value2) {
      return null;
    }
    patch.chat = value2;
  }
  if (hasField("customs")) {
    const value3 = protocolHelper15(input.customs);
    if (!value3) {
      return null;
    }
    patch.customs = value3;
  }
  if (hasField("series")) {
    const values2 = protocolHelper14(input.series, 2, value4 => protocolHelper5(value4, 0, 1e6) ? value4 : null);
    if (!values2 || values2.length !== 2) {
      return null;
    }
    patch.series = [values2[0], values2[1]];
  }
  return patch;
}
const protocolTable1 = ["code", "phase", "isPublic", "hostId", "seats", "watchers", "court", "rules", "countdown", "chat", "customs", "series"];
function protocolHelper16(value) {
  const lobbyPatch = parseLobbyPatch(value);
  if (lobbyPatch && protocolTable1.every(item => lobbyPatch[item] !== undefined)) {
    return lobbyPatch;
  }
  return null;
}
// Require a known court, valid rules, six athlete IDs and equally sized slot and driver lists of at most six, deriving each slot's team from its athlete index and deferring ID lookup.
function parseRoomMatchStart(input) {
  if (!protocolHelper4(input) || !protocolHelper5(input.no, 0, 1e9) || !protocolHelper5(input.seed, 0, 4294967295) || !hasCourt(input.court)) {
    return null;
  }
  const rules = parseRoomRules(input.rules);
  const athleteIds = protocolHelper14(input.athletes, athleteCount, value => protocolHelper6(value) ? value : null);
  const slots = protocolHelper14(input.slots, maximumSlots, entry => protocolHelper4(entry) && protocolHelper5(entry.athlete, 0, athleteCount - 1) && protocolHelper8(entry.lock) ? {
    team: entry.athlete < athleteCount / 2 ? 0 : 1,
    athlete: entry.athlete,
    lock: entry.lock,
    name: normalizeRoomText(entry.name, roomLimits.name + 4)
  } : null);
  const drivers = protocolHelper14(input.drivers, maximumSlots, value => protocolHelper4(value) && protocolHelper6(value.peer) && protocolHelper5(value.player, 0, roomLimits.localPlayers - 1) ? {
    peer: value.peer,
    player: value.player
  } : null);
  if (!rules || !athleteIds || athleteIds.length !== athleteCount || !slots || !drivers || slots.length !== drivers.length) {
    return null;
  }
  return {
    no: input.no,
    seed: input.seed,
    court: input.court,
    rules,
    athletes: athleteIds,
    slots,
    drivers
  };
}
function protocolHelper17(value) {
  if (!protocolHelper4(value) || !protocolHelper4(value.clients) || !protocolHelper5(value.nextId, 0, 1e9) || !protocolHelper5(value.nextChat, 0, 1e9) || !protocolHelper5(value.matches, 0, 1e9)) {
    return null;
  }
  const clients = {};
  const values = Object.entries(value.clients);
  if (values.length > roomLimits.clients * 2) {
    return null;
  }
  for (const [value2, value3] of values) {
    if (!protocolHelper6(value2) || !protocolHelper4(value3) || !protocolHelper7(value3.key) || !protocolHelper5(value3.index, 0, 255) || !protocolHelper5(value3.order, 0, 1e9)) {
      return null;
    }
    clients[value2] = {
      key: value3.key,
      index: value3.index,
      order: value3.order
    };
  }
  return {
    clients,
    nextId: value.nextId,
    nextChat: value.nextChat,
    matches: value.matches
  };
}
function protocolHelper18(value) {
  if (!protocolHelper4(value) || !protocolHelper6(value.code, 8) || !protocolHelper5(value.players, 0, 99) || !protocolHelper5(value.max, 0, 99) || value.court !== "random" && !hasCourt(value.court) || typeof value.phase != "string" || !protocolObject2.has(value.phase)) {
    return null;
  }
  return {
    code: value.code,
    players: value.players,
    max: value.max,
    court: value.court,
    phase: value.phase,
    host: normalizeRoomText(value.host, roomLimits.name + 4)
  };
}
// Decode host replies, requiring a complete lobby and a valid or explicitly null start for welcome, allowing partial lobby patches and filtering invalid entries from the first 16 pings or 200 room listings.
function parseRoomHostMessage(input) {
  const message = protocolHelper11(input);
  if (!protocolHelper4(message)) {
    return null;
  }
  switch (message.t) {
    case "welcome":
      {
        const lobby = protocolHelper16(message.lobby);
        const start = message.start === null ? null : parseRoomMatchStart(message.start);
        if (!lobby || !protocolHelper6(message.you) || !protocolHelper5(message.index, 0, 255) || message.start !== null && !start) {
          return null;
        }
        return {
          t: "welcome",
          you: message.you,
          index: message.index,
          lobby,
          start
        };
      }
    case "lobby":
      {
        const patch = parseLobbyPatch(message.patch);
        if (patch) {
          return {
            t: "lobby",
            patch
          };
        }
        return null;
      }
    case "chat":
      {
        const value = protocolHelper13(message.m);
        if (value) {
          return {
            t: "chat",
            m: value
          };
        }
        return null;
      }
    case "pings":
      {
        if (!protocolHelper4(message.p)) {
          return null;
        }
        const options2 = {};
        for (const [item, item2] of Object.entries(message.p).slice(0, roomLimits.clients)) {
          if (protocolHelper6(item) && protocolHelper9(item2)) {
            options2[item] = item2;
          }
        }
        return {
          t: "pings",
          p: options2
        };
      }
    case "start":
      {
        const start2 = parseRoomMatchStart(message.start);
        if (start2) {
          return {
            t: "start",
            start: start2
          };
        }
        return null;
      }
    case "ping":
      if (protocolHelper5(message.n, 0, 4294967295)) {
        return {
          t: "ping",
          n: message.n
        };
      }
      return null;
    case "gone":
      if (typeof message.why == "string" && protocolObject3.has(message.why)) {
        return {
          t: "gone",
          why: message.why,
          text: normalizeRoomText(message.text, 160)
        };
      }
      return null;
    case "keys":
      {
        const keys = protocolHelper17(message.keys);
        if (keys) {
          return {
            t: "keys",
            keys
          };
        }
        return null;
      }
    case "rooms":
      if (Array.isArray(message.rooms)) {
        return {
          t: "rooms",
          rooms: message.rooms.slice(0, 200).map(protocolHelper18).filter(item3 => item3 !== null)
        };
      }
      return null;
    default:
      return null;
  }
}
const protocolObject4 = new Uint32Array(64);
const protocolObject5 = new Uint32Array(8);
{
  let result = 0;
  for (let index7 = 2; result < 64; index7++) {
    let enabled = true;
    for (let index8 = 2; index8 * index8 <= index7; index8++) {
      if (index7 % index8 === 0) {
        enabled = false;
        break;
      }
    }
    if (!enabled) {
      continue;
    }
    const apply = value4 => (value4 - Math.floor(value4)) * 4294967296 >>> 0;
    if (result < 8) {
      protocolObject5[result] = apply(Math.sqrt(index7));
    }
    protocolObject4[result++] = apply(Math.cbrt(index7));
  }
}

export { ProtocolController1, RoomTokenBucket, buildRoomMatchConfig, isValidSnapshotState, normalizeRoomCode, normalizeRoomText, parseRoomClientMessage, parseRoomHostMessage, protocolHelper1, protocolHelper18, protocolHelper2, protocolHelper5, protocolLimit1, protocolLimit2, protocolObject4, protocolObject5, protocolText1, protocolText2, resolveRoomAthlete, roomGameDataHash, roomLimits }
