// Compatibility checks, errors, timing and message validation. See issues 110.

import { isBoolean, isEncodedKey, isIntegerBetween, isMessageRecord, isRoomIdentifier, normalizeRoomText, roomLimits } from './fields.js'
import { athleteCount } from '../../catalog/rules.js'
import { validateAthlete } from '../../catalog/validation.js'
import { hasAthlete, hasCourt } from '../../catalog/lookups.js'
import { parseRoomRules } from './rules.js'
import { readRoomJSON } from './json.js'

// Rebuild actions with nonempty names or chat capped at 14 or 140 code points respectively, seats 0–5, players 0–3 and matching custom definitions where supplied, leaving permissions and contested picks to the host.
function parseRoomAction(action) {
  if (!isMessageRecord(action)) {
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
      if (isIntegerBetween(action.seat, 0, athleteCount - 1) && isIntegerBetween(action.player, 0, roomLimits.localPlayers - 1)) {
        return {
          t: "sit",
          seat: action.seat,
          player: action.player
        };
      }
      return null;
    case "stand":
      if (isIntegerBetween(action.player, 0, roomLimits.localPlayers - 1)) {
        return {
          t: "stand",
          player: action.player
        };
      }
      return null;
    case "athlete":
      {
        if (!isIntegerBetween(action.seat, 0, athleteCount - 1) || !isRoomIdentifier(action.id)) {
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
      if (isBoolean(action.ready)) {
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
      if (isBoolean(action.on)) {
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
      if (isRoomIdentifier(action.peer)) {
        return {
          t: "kick",
          peer: action.peer
        };
      }
      return null;
    case "cpu":
      if (isIntegerBetween(action.seat, 0, athleteCount - 1) && isBoolean(action.on)) {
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
function parseEntryRequest(request) {
  if (isMessageRecord(request)) {
    if (request.kind === "create") {
      return {
        kind: "create",
        isPublic: request.isPublic === true
      };
    }
    if (request.kind === "join" && typeof request.code == "string" && request.code.length <= 16) {
      return {
        kind: "join",
        code: request.code
      };
    }
    if (request.kind === "quick") {
      return {
        kind: "quick"
      };
    }
  }
}
// Check the version and data ranges and the 64-digit lowercase hex key, default an empty name to PLAYER and retain valid optional resume and want fields without normalizing the join code.
function parseRoomHello(input) {
  if (!isIntegerBetween(input.v, 0, 1e9) || !isIntegerBetween(input.data, 0, 4294967295) || !isEncodedKey(input.key)) {
    return null;
  }
  const hello = {
    t: "hello",
    v: input.v,
    data: input.data,
    key: input.key,
    name: normalizeRoomText(input.name, roomLimits.name) || "PLAYER"
  };
  if (isRoomIdentifier(input.resume)) {
    hello.resume = input.resume;
  }
  const entryRequest = parseEntryRequest(input.want);
  if (entryRequest) {
    hello.want = entryRequest;
  }
  return hello;
}
// Read JSON text or an object and return a validated hello, act, pong, bye or list message, rejecting malformed or unknown messages with null.
function parseRoomClientMessage(input) {
  const message = readRoomJSON(input);
  if (!isMessageRecord(message)) {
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
      if (isIntegerBetween(message.n, 0, 4294967295)) {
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

export { parseRoomClientMessage }
