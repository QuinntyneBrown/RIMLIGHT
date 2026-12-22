// Compatibility checks, errors, timing and message validation. See issues 110.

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
const isMessageRecord = value => typeof value == "object" && value !== null && !Array.isArray(value);
const isIntegerBetween = (value, min, max) => typeof value == "number" && Number.isInteger(value) && value >= min && value <= max;
const roomProtocolVersion = 4;
const defaultPlayerName = "PLAYER 1";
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
const codeAlphabet = "CDFGHJKLMNPQRTVWXZ3479";
const codeLength = 4;
// Uppercase the input and strip whitespace and hyphens, returning null unless exactly four characters from CDFGHJKLMNPQRTVWXZ3479 remain.
function normalizeRoomCode(rawCode) {
  const code = rawCode.toUpperCase().replace(/[\s-]/g, "");
  if (code.length !== codeLength) {
    return null;
  }
  for (const item of code) {
    if (!codeAlphabet.includes(item)) {
      return null;
    }
  }
  return code;
}
const isRoomIdentifier = (value, maxLength = 64) => typeof value == "string" && value.length <= maxLength && /^[a-z0-9][\w.:-]*$/i.test(value);
const isEncodedKey = value => typeof value == "string" && /^[0-9a-f]{64}$/.test(value);
const isBoolean = value => typeof value == "boolean";
const isDuration = value => typeof value == "number" && Number.isFinite(value) && value >= 0 && value < 1e6;

export { RoomTokenBucket, codeAlphabet, codeLength, defaultPlayerName, isBoolean, isDuration, isEncodedKey, isIntegerBetween, isMessageRecord, isRoomIdentifier, normalizeRoomCode, normalizeRoomText, roomLimits, roomProtocolVersion }
