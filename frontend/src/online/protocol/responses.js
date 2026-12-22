// Compatibility checks, errors, timing and message validation. See issues 110.

import { isBoolean, isDuration, isEncodedKey, isIntegerBetween, isMessageRecord, isRoomIdentifier, normalizeRoomText, roomLimits } from './fields.js'
import { hasCourt } from '../../catalog/lookups.js'
import { parseRoomRules } from './rules.js'
import { parseBoundedList, parseChatLine, parseLobby, parseLobbyPatch, refusalReasons, roomPhases } from './lobby.js'
import { athleteCount, maximumSlots } from '../../catalog/rules.js'
import { readRoomJSON } from './json.js'

// Require a known court, valid rules, six athlete IDs and equally sized slot and driver lists of at most six, deriving each slot's team from its athlete index and deferring ID lookup.
function parseRoomMatchStart(input) {
  if (!isMessageRecord(input) || !isIntegerBetween(input.no, 0, 1e9) || !isIntegerBetween(input.seed, 0, 4294967295) || !hasCourt(input.court)) {
    return null;
  }
  const rules = parseRoomRules(input.rules);
  const athleteIds = parseBoundedList(input.athletes, athleteCount, value => isRoomIdentifier(value) ? value : null);
  const slots = parseBoundedList(input.slots, maximumSlots, entry => isMessageRecord(entry) && isIntegerBetween(entry.athlete, 0, athleteCount - 1) && isBoolean(entry.lock) ? {
    team: entry.athlete < athleteCount / 2 ? 0 : 1,
    athlete: entry.athlete,
    lock: entry.lock,
    name: normalizeRoomText(entry.name, roomLimits.name + 4)
  } : null);
  const drivers = parseBoundedList(input.drivers, maximumSlots, value => isMessageRecord(value) && isRoomIdentifier(value.peer) && isIntegerBetween(value.player, 0, roomLimits.localPlayers - 1) ? {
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
function parseAuthoritySnapshot(snapshot) {
  if (!isMessageRecord(snapshot) || !isMessageRecord(snapshot.clients) || !isIntegerBetween(snapshot.nextId, 0, 1e9) || !isIntegerBetween(snapshot.nextChat, 0, 1e9) || !isIntegerBetween(snapshot.matches, 0, 1e9)) {
    return null;
  }
  const clients = {};
  const values = Object.entries(snapshot.clients);
  if (values.length > roomLimits.clients * 2) {
    return null;
  }
  for (const [value, value2] of values) {
    if (!isRoomIdentifier(value) || !isMessageRecord(value2) || !isEncodedKey(value2.key) || !isIntegerBetween(value2.index, 0, 255) || !isIntegerBetween(value2.order, 0, 1e9)) {
      return null;
    }
    clients[value] = {
      key: value2.key,
      index: value2.index,
      order: value2.order
    };
  }
  return {
    clients,
    nextId: snapshot.nextId,
    nextChat: snapshot.nextChat,
    matches: snapshot.matches
  };
}
function parseRoomSummary(summary) {
  if (!isMessageRecord(summary) || !isRoomIdentifier(summary.code, 8) || !isIntegerBetween(summary.players, 0, 99) || !isIntegerBetween(summary.max, 0, 99) || summary.court !== "random" && !hasCourt(summary.court) || typeof summary.phase != "string" || !roomPhases.has(summary.phase)) {
    return null;
  }
  return {
    code: summary.code,
    players: summary.players,
    max: summary.max,
    court: summary.court,
    phase: summary.phase,
    host: normalizeRoomText(summary.host, roomLimits.name + 4)
  };
}
// Decode host replies, requiring a complete lobby and a valid or explicitly null start for welcome, allowing partial lobby patches and filtering invalid entries from the first 16 pings or 200 room listings.
function parseRoomHostMessage(input) {
  const message = readRoomJSON(input);
  if (!isMessageRecord(message)) {
    return null;
  }
  switch (message.t) {
    case "welcome":
      {
        const lobby = parseLobby(message.lobby);
        const start = message.start === null ? null : parseRoomMatchStart(message.start);
        if (!lobby || !isRoomIdentifier(message.you) || !isIntegerBetween(message.index, 0, 255) || message.start !== null && !start) {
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
        const chatLine = parseChatLine(message.m);
        if (chatLine) {
          return {
            t: "chat",
            m: chatLine
          };
        }
        return null;
      }
    case "pings":
      {
        if (!isMessageRecord(message.p)) {
          return null;
        }
        const options2 = {};
        for (const [item, item2] of Object.entries(message.p).slice(0, roomLimits.clients)) {
          if (isRoomIdentifier(item) && isDuration(item2)) {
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
      if (isIntegerBetween(message.n, 0, 4294967295)) {
        return {
          t: "ping",
          n: message.n
        };
      }
      return null;
    case "gone":
      if (typeof message.why == "string" && refusalReasons.has(message.why)) {
        return {
          t: "gone",
          why: message.why,
          text: normalizeRoomText(message.text, 160)
        };
      }
      return null;
    case "keys":
      {
        const keys = parseAuthoritySnapshot(message.keys);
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
          rooms: message.rooms.slice(0, 200).map(parseRoomSummary).filter(item3 => item3 !== null)
        };
      }
      return null;
    default:
      return null;
  }
}

export { parseRoomHostMessage, parseRoomSummary }
