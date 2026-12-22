// Stream fragmentation, message assembly and page transport. See issues 113.

import { isIntegerBetween } from '../protocol/fields.js'

const maxChunkBytes = 560;
const maxPartialCharacters = 12e4;
const pageTextEncoder = new TextEncoder();
const utf8Length = value => pageTextEncoder.encode(value).length;
// Exchange double quotes and tildes to reduce JSON escaping on send and apply the same swap after assembly to restore both characters.
const swapPageQuotesAndTildes = text => text.replace(/["~]/g, value => value === '"' ? "~" : '"');
// Count the UTF-8 bytes of an escaped JSON string without its two enclosing quotes for chunk sizing and batch budgeting.
const measureJsonStringContentBytes = text => utf8Length(JSON.stringify(text)) - 2;
// Swap quotes and tildes, limit each payload to 560 JSON-escaped UTF-8 bytes before tagging and mark a whole message with A or its first, middle and final chunks with B, C and D.
function splitPageMessage(message) {
  const swappedText = swapPageQuotesAndTildes(message);
  if (measureJsonStringContentBytes(swappedText) <= maxChunkBytes) {
    return [`A${swappedText}`];
  }
  const parts = [];
  let offset = 0;
  for (; offset < swappedText.length;) {
    let minValue = Math.min(swappedText.length, offset + maxChunkBytes);
    for (; measureJsonStringContentBytes(swappedText.slice(offset, minValue)) > maxChunkBytes;) {
      minValue = offset + Math.max(1, Math.floor((minValue - offset) * .7));
    }
    parts.push(swappedText.slice(offset, minValue));
    offset = minValue;
  }
  return parts.map((item, index) => (index === 0 ? "B" : index === parts.length - 1 ? "D" : "C") + item);
}
// Queue chunks from sequence 1, discard the acknowledged prefix and pack the remainder in order, always including the first pending chunk even when it exceeds the byte budget.
class PageMessageOutbox {
  constructor(streamId) {
    this.stream = streamId;
  }
  first = 1;
  waiting = [];
  push(message) {
    this.waiting.push(...splitPageMessage(message));
  }
  get empty() {
    return this.waiting.length === 0;
  }
  get length() {
    return this.waiting.length;
  }
  get done() {
    return this.first - 1;
  }
  get last() {
    return this.first + this.waiting.length - 1;
  }
  read(acknowledgedThrough) {
    const removeCount = Math.min(this.waiting.length, acknowledgedThrough - this.first + 1);
    if (!(removeCount <= 0)) {
      this.waiting.splice(0, removeCount);
      this.first += removeCount;
    }
  }
  pack(budgetBytes) {
    const batch = [this.stream, this.first];
    let remainingBytes = budgetBytes - 24;
    for (const item28 of this.waiting) {
      remainingBytes -= measureJsonStringContentBytes(item28) + 3;
      if (remainingBytes < 0 && batch.length > 2) {
        break;
      }
      batch.push(item28);
    }
    return batch;
  }
}
// Accept arrays shorter than 200 entries with an unsigned 32-bit stream ID, a first sequence from 1 to 1,000,000,000 and zero or more string chunks.
function isPageChunkBatch(batch) {
  return Array.isArray(batch) && batch.length < 200 && isIntegerBetween(batch[0], 0, 4294967295) && isIntegerBetween(batch[1], 1, 1e9) && batch.every((item, index) => index < 2 || typeof item == "string");
}
// Skip duplicate sequences and discard partial messages on a gap or stream change, still delivering complete messages from that batch before returning false to signal discontinuity.
class PageMessageInbox {
  stream = -1;
  last = 0;
  part = null;
  take(batch, onMessage) {
    const [streamId, firstSequence] = batch;
    let continuous = true;
    if (streamId !== this.stream) {
      continuous = this.stream < 0 && firstSequence === 1;
      this.stream = streamId;
      this.last = firstSequence - 1;
      this.part = null;
    } else {
      if (firstSequence > this.last + 1) {
        continuous = false;
        this.last = firstSequence - 1;
        this.part = null;
      }
    }
    for (let index16 = 2; index16 < batch.length; index16++) {
      const last = firstSequence + index16 - 2;
      if (last <= this.last) {
        continue;
      }
      this.last = last;
      const values2 = batch[index16];
      const part = values2.slice(1);
      let result2 = null;
      switch (values2[0]) {
        case "A":
          result2 = part;
          this.part = null;
          break;
        case "B":
          this.part = part;
          break;
        case "C":
          if (this.part !== null) {
            this.part += part;
          }
          break;
        case "D":
          if (this.part !== null) {
            result2 = this.part + part;
          }
          this.part = null;
          break;
      }
      if (this.part !== null && this.part.length > maxPartialCharacters) {
        this.part = null;
      }
      if (result2 !== null && onMessage(swapPageQuotesAndTildes(result2)) === false) {
        break;
      }
    }
    return continuous;
  }
}
function encodePageBytes(bytes) {
  let text = "";
  for (let index = 0; index < bytes.length; index++) {
    text += String.fromCharCode(bytes[index]);
  }
  return btoa(text);
}
function decodePageBytes(encoded) {
  try {
    const values = atob(encoded);
    const uint8Array = new Uint8Array(values.length);
    for (let index = 0; index < values.length; index++) {
      uint8Array[index] = values.charCodeAt(index);
    }
    return uint8Array;
  } catch {
    return null;
  }
}

export { PageMessageInbox, PageMessageOutbox, decodePageBytes, encodePageBytes, isPageChunkBatch }
