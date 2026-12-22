// Compatibility checks, errors, timing and message validation. See issues 110.

const sha256RoundConstants = new Uint32Array(64);
const sha256InitialState = new Uint32Array(8);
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
      sha256InitialState[result] = apply(Math.sqrt(index7));
    }
    sha256RoundConstants[result++] = apply(Math.cbrt(index7));
  }
}
const rotateRight32 = (value, count) => value >>> count | value << 32 - count;
function hashRoomKey(hex) {
  const length = hex.length;
  const value = (length + 8 >> 6) + 1;
  const uint8Array = new Uint8Array(value * 64);
  for (let index = 0; index < length; index++) {
    uint8Array[index] = hex.charCodeAt(index) & 255;
  }
  uint8Array[length] = 128;
  const dataView = new DataView(uint8Array.buffer);
  dataView.setUint32(uint8Array.length - 4, length * 8);
  const values = sha256InitialState.slice();
  const uint32Array = new Uint32Array(64);
  for (let index2 = 0; index2 < value; index2++) {
    for (let index3 = 0; index3 < 16; index3++) {
      uint32Array[index3] = dataView.getUint32(index2 * 64 + index3 * 4);
    }
    for (let index4 = 16; index4 < 64; index4++) {
      const value2 = rotateRight32(uint32Array[index4 - 15], 7) ^ rotateRight32(uint32Array[index4 - 15], 18) ^ uint32Array[index4 - 15] >>> 3;
      const value3 = rotateRight32(uint32Array[index4 - 2], 17) ^ rotateRight32(uint32Array[index4 - 2], 19) ^ uint32Array[index4 - 2] >>> 10;
      uint32Array[index4] = uint32Array[index4 - 16] + value2 + uint32Array[index4 - 7] + value3;
    }
    const value4 = values.slice();
    for (let index5 = 0; index5 < 64; index5++) {
      const value5 = rotateRight32(value4[4], 6) ^ rotateRight32(value4[4], 11) ^ rotateRight32(value4[4], 25);
      const value6 = value4[4] & value4[5] ^ ~value4[4] & value4[6];
      const value7 = value4[7] + value5 + value6 + sha256RoundConstants[index5] + uint32Array[index5] >>> 0;
      const value8 = rotateRight32(value4[0], 2) ^ rotateRight32(value4[0], 13) ^ rotateRight32(value4[0], 22);
      const value9 = value4[0] & value4[1] ^ value4[0] & value4[2] ^ value4[1] & value4[2];
      value4[7] = value4[6];
      value4[6] = value4[5];
      value4[5] = value4[4];
      value4[4] = value4[3] + value7;
      value4[3] = value4[2];
      value4[2] = value4[1];
      value4[1] = value4[0];
      value4[0] = value7 + value8 + value9;
    }
    for (let index6 = 0; index6 < 8; index6++) {
      values[index6] += value4[index6];
    }
  }
  let text = "";
  for (const value10 of values) {
    text += value10.toString(16).padStart(8, "0");
  }
  return text;
}
const roomPassCount = 1e3;
const roomResumeWindow = 40;
function makeRoomPass(seed, pass) {
  let result = hashRoomKey(seed);
  for (let index = 0; index < pass; index++) {
    result = hashRoomKey(result);
  }
  return result;
}
function acceptsRoomPass(key, previous) {
  let key2 = key;
  for (let index = 0; index < roomResumeWindow; index++) {
    if (key2 = hashRoomKey(key2), key2 === previous) {
      return true;
    }
  }
  return false;
}

export { acceptsRoomPass, hashRoomKey, makeRoomPass, roomPassCount }
