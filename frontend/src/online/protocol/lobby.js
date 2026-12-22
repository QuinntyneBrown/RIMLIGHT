// Compatibility checks, errors, timing and message validation. See issues 110.

import { isBoolean, isDuration, isIntegerBetween, isMessageRecord, isRoomIdentifier, normalizeRoomText, roomLimits } from './fields.js'
import { athleteCount } from '../../catalog/rules.js'
import { validateAthlete } from '../../catalog/validation.js'
import { hasAthlete, hasCourt } from '../../catalog/lookups.js'
import { parseRoomRules } from './rules.js'

const roomPhases = new Set(["lobby", "starting", "match", "results"]);
const refusalReasons = new Set(["version", "full", "missing", "kicked", "closed", "replaced", "flood", "refused"]);
function parseLobbySeat(seat, index) {
  if (!isMessageRecord(seat) || seat.index !== index || seat.kind !== "open" && seat.kind !== "human" && seat.kind !== "cpu" || !isRoomIdentifier(seat.athlete) || !isBoolean(seat.ready) || !isIntegerBetween(seat.player, 0, roomLimits.localPlayers - 1) || !isDuration(seat.ping) || seat.peer !== null && !isRoomIdentifier(seat.peer)) {
    return null;
  }
  return {
    team: index < athleteCount / 2 ? 0 : 1,
    index,
    kind: seat.kind,
    peer: seat.peer,
    player: seat.player,
    name: normalizeRoomText(seat.name, roomLimits.name + 4),
    athlete: seat.athlete,
    ready: seat.ready,
    ping: seat.ping,
    away: seat.away === true
  };
}
function parseChatLine(line) {
  if (!isMessageRecord(line) || !isIntegerBetween(line.id, 0, 1e9) || typeof line.from != "string" || line.from.length > 48) {
    return null;
  }
  const record = {
    id: line.id,
    from: line.from,
    name: normalizeRoomText(line.name, roomLimits.name + 4),
    text: normalizeRoomText(line.text, roomLimits.chat + 60)
  };
  if (line.system === true) {
    record.system = true;
  }
  return record;
}
function parseBoundedList(entries, maxLength, parseEntry) {
  if (!Array.isArray(entries) || entries.length > maxLength) {
    return null;
  }
  const items = [];
  for (let index = 0; index < entries.length; index++) {
    const entry = parseEntry(entries[index], index);
    if (entry === null) {
      return null;
    }
    items.push(entry);
  }
  return items;
}
function parseCustomRoster(customs) {
  if (!isMessageRecord(customs) || Object.keys(customs).length > 12) {
    return null;
  }
  const options2 = {};
  for (const [item, item2] of Object.entries(customs)) {
    const value = validateAthlete(item2);
    if (!value.ok || value.def.id !== item || hasAthlete(item)) {
      return null;
    }
    options2[item] = value.def;
  }
  return options2;
}
// Copy only recognized, defined fields into a fresh patch and reject the entire patch if any fails validation, requiring all six seats in index order whenever seats are supplied.
function parseLobbyPatch(input) {
  if (!isMessageRecord(input)) {
    return null;
  }
  const patch = {};
  const hasField = value => input[value] !== undefined;
  if (hasField("code")) {
    if (!isRoomIdentifier(input.code, 8)) {
      return null;
    }
    patch.code = input.code;
  }
  if (hasField("phase")) {
    if (typeof input.phase != "string" || !roomPhases.has(input.phase)) {
      return null;
    }
    patch.phase = input.phase;
  }
  if (hasField("isPublic")) {
    if (!isBoolean(input.isPublic)) {
      return null;
    }
    patch.isPublic = input.isPublic;
  }
  if (hasField("hostId")) {
    if (!isRoomIdentifier(input.hostId)) {
      return null;
    }
    patch.hostId = input.hostId;
  }
  if (hasField("seats")) {
    const values = parseBoundedList(input.seats, athleteCount, parseLobbySeat);
    if (!values || values.length !== athleteCount) {
      return null;
    }
    patch.seats = values;
  }
  if (hasField("watchers")) {
    const boundedList = parseBoundedList(input.watchers, roomLimits.clients, record => isMessageRecord(record) && isRoomIdentifier(record.id) ? {
      id: record.id,
      name: normalizeRoomText(record.name, roomLimits.name + 4)
    } : null);
    if (!boundedList) {
      return null;
    }
    patch.watchers = boundedList;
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
    if (!isIntegerBetween(input.countdown, 0, 60)) {
      return null;
    }
    patch.countdown = input.countdown;
  }
  if (hasField("chat")) {
    const boundedList2 = parseBoundedList(input.chat, roomLimits.chatLog, parseChatLine);
    if (!boundedList2) {
      return null;
    }
    patch.chat = boundedList2;
  }
  if (hasField("customs")) {
    const customRoster = parseCustomRoster(input.customs);
    if (!customRoster) {
      return null;
    }
    patch.customs = customRoster;
  }
  if (hasField("series")) {
    const values2 = parseBoundedList(input.series, 2, value => isIntegerBetween(value, 0, 1e6) ? value : null);
    if (!values2 || values2.length !== 2) {
      return null;
    }
    patch.series = [values2[0], values2[1]];
  }
  return patch;
}
const requiredLobbyFields = ["code", "phase", "isPublic", "hostId", "seats", "watchers", "court", "rules", "countdown", "chat", "customs", "series"];
function parseLobby(lobby) {
  const lobbyPatch = parseLobbyPatch(lobby);
  if (lobbyPatch && requiredLobbyFields.every(item => lobbyPatch[item] !== undefined)) {
    return lobbyPatch;
  }
  return null;
}

export { parseBoundedList, parseChatLine, parseLobby, parseLobbyPatch, refusalReasons, roomPhases }
