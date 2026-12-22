// Stream fragmentation, message assembly and page transport. See issues 113.

import { isIntegerBetween, normalizeRoomText, roomProtocolVersion } from '../protocol/fields.js'
import { isPageChunkBatch } from './chunks.js'
import { peekSnapshotTick } from '../codec/snapshots.js'

const pagePresenceBudget = 3500;
const pageSnapshotBudget = 1950;
const pageHostExpiryMs = 5e3;
const pageCloseGraceMs = 1200;
const pageHostHeader = (epoch, beat, lastWord, player) => [roomProtocolVersion, epoch, beat, lastWord, player];
// Read the epoch and player from the host header and the stream ID from a valid chunk batch, using zero for a missing or invalid final sequence.
function readPageHostAnnouncement(presence) {
  const {
    h: hostHeader,
    o: chunkBatch
  } = presence;
  if (!Array.isArray(hostHeader) || !isIntegerBetween(hostHeader[1], 0, 1e9) || !isPageChunkBatch(chunkBatch)) {
    return null;
  }
  return {
    epoch: hostHeader[1],
    lastWord: isIntegerBetween(hostHeader[3], 1, 1e9) ? hostHeader[3] : 0,
    player: normalizeRoomText(hostHeader[4], 64),
    stream: chunkBatch[0]
  };
}
function readPageOffer(presence) {
  const {
    c: presence2
  } = presence;
  if (Array.isArray(presence2) && isIntegerBetween(presence2[0], 0, 1e9) && isIntegerBetween(presence2[1], 0, 1e15)) {
    return {
      epoch: presence2[0],
      progress: presence2[1]
    };
  }
  return null;
}
// Read the guest's two acknowledgement fields as a nonzero host stream ID and the last host sequence consumed, with zero meaning no chunks yet.
function readPageGuestAck(presence) {
  const {
    k: ackPair
  } = presence;
  if (Array.isArray(ackPair) && ackPair.length === 2 && isIntegerBetween(ackPair[0], 1, 4294967295) && isIntegerBetween(ackPair[1], 0, 1e9)) {
    return [ackPair[0], ackPair[1]];
  }
  return null;
}
// Look up the first matching guest stream in the host's acknowledgement pairs, returning its sequence, -1 for a lost guest or null for a missing or invalid acknowledgement.
function findPageHostAck(presence, guestStreamId) {
  const {
    k: ackPairs
  } = presence;
  if (!Array.isArray(ackPairs)) {
    return null;
  }
  for (let index = 0; index + 1 < ackPairs.length; index += 2) {
    if (ackPairs[index] === guestStreamId) {
      if (isIntegerBetween(ackPairs[index + 1], -1, 1e9)) {
        return ackPairs[index + 1];
      }
      return null;
    }
  }
  return null;
}
// Prefix the JSON with the recipient's base-36 stream ID and a pipe, leaving the ID empty for broadcasts.
const encodePageHostMessage = (recipientStreamId, json) => `${recipientStreamId === null ? "" : recipientStreamId.toString(36)}|${json}`;
// Split at the first pipe to recover a base-36 recipient stream ID or null for broadcast while preserving pipes inside the JSON.
function decodePageHostMessage(message) {
  const separatorIndex = message.indexOf("|");
  const recipientText = message.slice(0, separatorIndex);
  return {
    to: recipientText ? parseInt(recipientText, 36) : null,
    json: message.slice(separatorIndex + 1)
  };
}
const newPageStream = environment => environment.random() >>> 0 || 1;
const pageProgress = copy => Math.max(copy.keys?.matches ?? 0, copy.start?.no ?? 0) * 1e7 + (copy.frame ? peekSnapshotTick(copy.frame) : 0);

export { decodePageHostMessage, encodePageHostMessage, findPageHostAck, newPageStream, pageCloseGraceMs, pageHostExpiryMs, pageHostHeader, pagePresenceBudget, pageProgress, pageSnapshotBudget, readPageGuestAck, readPageHostAnnouncement, readPageOffer }
