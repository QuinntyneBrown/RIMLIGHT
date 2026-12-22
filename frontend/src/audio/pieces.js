// Track queue, catalog, music selection and playback. See issues 084.

import { audioSampleRate } from './synthesis.js'

const decodedMusicBudgetBytes = 45e6;
const concurrentPieceFetches = 2;
const pieceTimeoutMs = 25e3;
const retryDelayMs = 6e3;
const maxRetryExponent = 4;
const brokenDecodeLimit = 3;
// Convert four-beat bars to seconds at the song's original tempo, excluding the padding in the decoded file.
const getPieceDurationSeconds = (song, pieceIndex) => song.pieces[pieceIndex].bars * 240 / song.bpm;
// Cache pieces by file path, resolve each fetch against document.baseURI and reject a byte count mismatch before decoding.
class MusicPieceCache {
  items = new Map();
  list = [];
  decoder = null;
  waiting = [];
  onCut = () => {};
  shut = false;
  item(request) {
    const {
      file: filePath
    } = request.song.pieces[request.piece];
    let entry = this.items.get(filePath);
    if (!entry) {
      this.items.set(filePath, entry = {
        need: request,
        size: (getPieceDurationSeconds(request.song, request.piece) + request.song.mark + (request.song.start ?? request.song.lead) + request.song.tail) * audioSampleRate * 8,
        raw: null,
        cut: null,
        busy: "",
        lost: 0,
        failed: 0,
        broken: 0,
        stop: null
      });
    }
    return entry;
  }
  get(song, pieceIndex) {
    return this.items.get(song.pieces[pieceIndex].file)?.cut ?? null;
  }
  came(song, pieceIndex) {
    const entry = this.items.get(song.pieces[pieceIndex].file);
    return !!entry && !!(entry.cut || entry.raw);
  }
  lost(song, pieceIndex) {
    return performance.now() < (this.items.get(song.pieces[pieceIndex].file)?.lost ?? 0);
  }
  get used() {
    let result2 = 0;
    for (const item26 of this.items.values()) {
      if (item26.cut) {
        result2 += item26.cut.buffer.length * item26.cut.buffer.numberOfChannels * 4;
      }
    }
    return result2;
  }
  get idle() {
    return this.shut || !this.list.some(item26 => item26.busy || this.open(item26));
  }
  want(requests) {
    this.list = [];
    for (const request of requests) {
      const value4 = this.item(request);
      if (!this.list.includes(value4)) {
        this.list.push(value4);
      }
    }
    this.work();
  }
  settled() {
    if (this.idle) {
      return Promise.resolve();
    }
    return new Promise(resolve => this.waiting.push(resolve));
  }
  open(entry) {
    return !entry.cut && !entry.busy && performance.now() >= entry.lost && this.fits(entry);
  }
  fits(entry) {
    let estimatedBytes = 0;
    for (const [item26, item27] of this.list.entries()) {
      if (estimatedBytes += item27.size, item27 === entry) {
        return item26 < 2 || estimatedBytes <= decodedMusicBudgetBytes;
      }
    }
    return false;
  }
  work() {
    if (this.shut || typeof OfflineAudioContext === "undefined") {
      return;
    }
    const activeFetches = [...this.items.values()].filter(item28 => item28.busy === "line");
    for (const item26 of this.list) {
      if (this.open(item26)) {
        if (item26.raw) {
          this.decode(item26);
          continue;
        }
        if (activeFetches.length >= concurrentPieceFetches) {
          const value4 = activeFetches.find(item28 => !this.list.includes(item28));
          if (!value4) {
            continue;
          }
          value4.stop?.();
          activeFetches.splice(activeFetches.indexOf(value4), 1);
        }
        activeFetches.push(item26);
        this.fetch(item26);
      }
    }
    if (this.idle) {
      for (const item27 of this.waiting.splice(0)) {
        item27();
      }
    }
  }
  async fetch(entry) {
    const abortController = new AbortController();
    const timeoutId = setTimeout(() => abortController.abort(), pieceTimeoutMs);
    let cancelledByQueue = false;
    entry.busy = "line";
    entry.stop = () => {
      cancelledByQueue = true;
      abortController.abort();
    };
    try {
      const {
        file,
        bytes
      } = entry.need.song.pieces[entry.need.piece];
      const value4 = await fetch(new URL(file, document.baseURI), {
        signal: abortController.signal,
        ...(entry.failed ? {
          cache: "reload"
        } : {})
      });
      if (!value4.ok) {
        throw new Error(`${value4.status}`);
      }
      const collection = await value4.blob();
      if (collection.size !== bytes) {
        throw new Error(`${collection.size} of ${bytes} bytes`);
      }
      entry.raw = collection;
    } catch (error) {
      if (!cancelledByQueue) {
        this.fail(entry, `did not come: ${String(error)}`);
      }
    }
    clearTimeout(timeoutId);
    entry.stop = null;
    entry.busy = "";
    this.work();
  }
  async decode(entry) {
    entry.busy = "decoder";
    this.clear(entry.size);
    try {
      this.decoder ??= new OfflineAudioContext(2, 1, audioSampleRate);
      const buffer = await this.decoder.decodeAudioData(await entry.raw.arrayBuffer());
      const first = findPieceStartFrame(buffer.getChannelData(0), entry.need.song);
      if (buffer.length < first + getPieceDurationSeconds(entry.need.song, entry.need.piece) * audioSampleRate) {
        throw new Error("something is missing");
      }
      entry.cut = {
        buffer,
        first
      };
    } catch (error) {
      entry.raw = null;
      this.fail(entry, `cannot be played: ${String(error)}`);
      if (++entry.broken >= brokenDecodeLimit) {
        entry.lost = 1 / 0;
      }
    }
    entry.busy = "";
    this.clear(0);
    if (entry.cut) {
      this.onCut(entry.need, entry.cut);
    }
    this.work();
  }
  fail(entry, reason) {
    entry.lost = performance.now() + retryDelayMs * 2 ** Math.min(entry.failed, maxRetryExponent);
    if (!entry.failed++) {
      console.warn(`audio: ${entry.need.song.pieces[entry.need.piece].file} ${reason}`);
    }
  }
  clear(requiredBytes) {
    const {
      list: requestedEntries
    } = this;
    for (const item26 of [...[...this.items.values()].filter(item27 => !requestedEntries.includes(item27)), ...requestedEntries.filter(item27 => !this.fits(item27)).reverse()]) {
      if (this.used + requiredBytes <= decodedMusicBudgetBytes) {
        return;
      }
      item26.cut = null;
    }
  }
}
// Starting at the first sample with magnitude at least 0.3, locate the strongest peak in a 1 ms window and add the start offset (or lead minus mark) in frames.
function findPieceStartFrame(firstChannel, song, sampleRate = audioSampleRate) {
  let thresholdFrame = 0;
  for (; thresholdFrame < firstChannel.length && Math.abs(firstChannel[thresholdFrame]) < .3;) {
    thresholdFrame++;
  }
  let peakFrame = thresholdFrame;
  for (let index = thresholdFrame; index < thresholdFrame + sampleRate / 1e3; index++) {
    if (Math.abs(firstChannel[index]) > Math.abs(firstChannel[peakFrame])) {
      peakFrame = index;
    }
  }
  return peakFrame + Math.round((song.start ?? song.lead - song.mark) * sampleRate);
}

export { MusicPieceCache, getPieceDurationSeconds }
