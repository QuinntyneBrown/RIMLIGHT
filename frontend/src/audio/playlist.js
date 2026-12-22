// Track queue, catalog, music selection and playback. See issues 084.

import { proceduralMusicChoice } from './synthesis.js'
import { getPieceDurationSeconds } from './pieces.js'
import musicCatalog from '../data/audio/playlist/musicCatalog.json' with {type:'json'}

// Keep the catalog IDs in priority order for menu, selection and results, and in rotation order for the ten courts.
const songIdsByCue = {
  menu: ["lemme-see-yo-hands"],
  select: ["night-city"],
  results: ["invincible", "lemme-see-yo-hands"],
  deepend: ["pool", "lemme-see-yo-hands"],
  underline: ["fugitive", "territorial", "pool"],
  nineclouds: ["wolf", "night-city"],
  pier: ["circus-act", "make-funk"],
  morro: ["phonk-ish", "lemme-see-yo-hands"],
  mirage: ["make-funk", "night-city"],
  icebox: ["territorial", "serial"],
  lantern: ["serial", "circus-act"],
  glasshouse: ["wolf", "invincible", "fugitive"],
  crown: ["invincible", "phonk-ish"]
};
const gamePointTrack = "dope";
// Exclude these three cues from match counts and individual song overrides while allowing the House beats choice to suppress all records.
const nonCourtMusicCues = new Set(["menu", "select", "results"]);
const maximumHookWait = 40;
const rotationCapSeconds = 80;
// Set the rotation threshold to twice the song's freshness interval, capped at 80 seconds, for use when another song is available.
const getSongRotationSeconds = song => Math.min(rotationCapSeconds, 2 * song.fresh);
const pieceAgeLimit = 30;
// Index the same song objects that Settings lists so playback can compare song identity and report the catalog's title and artist.
const musicCatalogById = new Map(musicCatalog.map(record => [record.id, record]));
// Return the catalog entry or null so invalid choices can be cleared and unknown playlist IDs skipped.
const findSongById = songId => musicCatalogById.get(songId) ?? null;
// Resolve a position in the song's form to a piece index before testing the piece's actual kind.
const isHookAtPosition = (song, formPosition) => song.pieces[song.form[formPosition]].kind === "hook";
// Accept both hook sections and other pieces listed as entry points, such as the verse that opens Night City.
const isSongEntryPosition = (song, formPosition) => isHookAtPosition(song, formPosition) || song.hooks.includes(song.form[formPosition]);
// Rotate playlists by match count, remember where to resume each song and prefer a results track absent from the last court's playlist or the player's explicit selection.
class MusicSelector {
  choice = null;
  matches = new Map();
  stopped = new Map();
  there = "";
  bill(cueId, previewNextMatch = false) {
    const isNonCourtCue = nonCourtMusicCues.has(cueId);
    const chosenSong = this.choice === null || isNonCourtCue ? null : findSongById(this.choice);
    if (this.choice === proceduralMusicChoice) {
      return {
        id: cueId,
        house: isNonCourtCue,
        songs: [],
        point: null
      };
    }
    if (chosenSong) {
      return {
        id: cueId,
        house: isNonCourtCue,
        songs: [chosenSong],
        point: null
      };
    }
    const avoidOnResults = this.choice === null ? songIdsByCue[this.there] ?? [] : [this.choice];
    const cueSongIds = songIdsByCue[cueId] ?? [];
    const songs = (cueId === "results" ? [cueSongIds.find(item29 => !avoidOnResults.includes(item29)) ?? cueSongIds[0]] : cueSongIds).map(findSongById).filter(item29 => item29 !== null);
    const rotationOffset = Math.max(0, (this.matches.get(cueId) ?? 0) - (previewNextMatch ? 0 : 1));
    return {
      id: cueId,
      house: isNonCourtCue,
      songs: songs.map((item29, index16) => songs[(index16 + rotationOffset) % songs.length]),
      point: isNonCourtCue ? null : findSongById(gamePointTrack)
    };
  }
  opened(courtCueId) {
    this.there = courtCueId;
    this.matches.set(courtCueId, (this.matches.get(courtCueId) ?? 0) + 1);
  }
  start(song, secondsSinceHook = 0) {
    const formLength = song.form.length;
    const resumePosition = this.stopped.get(song.id) ?? 0;
    const findFromResume = callback => {
      for (let index16 = 0; index16 < formLength; index16++) {
        if (callback(song, (resumePosition + index16) % formLength)) {
          return (resumePosition + index16) % formLength;
        }
      }
      return 0;
    };
    const entryPosition = findFromResume(isSongEntryPosition);
    if (isHookAtPosition(song, entryPosition) || secondsSinceHook + getPieceDurationSeconds(song, song.form[entryPosition]) <= maximumHookWait) {
      return entryPosition;
    }
    return findFromResume(isHookAtPosition);
  }
  leave(song, formPosition) {
    this.stopped.set(song.id, (formPosition + 1) % song.form.length);
  }
  slams(song, secondsSinceHook = 0, getPieceAgeSeconds = () => pieceAgeLimit) {
    const getHookDelayPenalty = value4 => +(song.pieces[value4].kind !== "hook" && secondsSinceHook + getPieceDurationSeconds(song, value4) > maximumHookWait);
    const getCappedAgeSeconds = value4 => Math.min(pieceAgeLimit, getPieceAgeSeconds(value4));
    return [...song.hooks].sort((left, right) => getHookDelayPenalty(left) - getHookDelayPenalty(right) || getCappedAgeSeconds(right) - getCappedAgeSeconds(left));
  }
  place(song, pieceIndex, afterPosition) {
    const formLength = song.form.length;
    for (let index16 = 1; index16 <= formLength; index16++) {
      if (song.form[(afterPosition + index16) % formLength] === pieceIndex) {
        return (afterPosition + index16) % formLength;
      }
    }
    return afterPosition;
  }
  past(song, formPosition) {
    const formLength = song.form.length;
    for (let index16 = 0; index16 < formLength; index16++) {
      if (song.pieces[song.form[(formPosition + index16) % formLength]].kind !== "break") {
        return (formPosition + index16) % formLength;
      }
    }
    return formPosition;
  }
  left({
    song,
    pos: formPosition,
    played: playedSeconds
  }) {
    let remainingSeconds = 0;
    for (let index16 = formPosition + 1; playedSeconds + remainingSeconds < getSongRotationSeconds(song); index16++) {
      remainingSeconds += getPieceDurationSeconds(song, song.form[index16 % song.form.length]);
    }
    return remainingSeconds;
  }
  enough({
    song,
    played: playedSeconds,
    other: hasAnotherSong
  }) {
    return hasAnotherSong && playedSeconds >= getSongRotationSeconds(song);
  }
  follow(playback, highEnergy) {
    const {
      song,
      pos: formPosition,
      since: secondsSinceHook,
      live: inMatch
    } = playback;
    const {
      form,
      loop: loopStart
    } = song;
    const findByHookStatus = (first, second) => {
      for (let index16 = first; index16 < form.length; index16++) {
        if (isHookAtPosition(song, index16) === second) {
          return index16;
        }
      }
      return -1;
    };
    if (this.enough(playback)) {
      return null;
    }
    const nextPosition = formPosition + 1 < form.length ? formPosition + 1 : loopStart;
    if (!inMatch) {
      return nextPosition;
    }
    const currentIsHook = isHookAtPosition(song, formPosition);
    if (isHookAtPosition(song, nextPosition)) {
      const value4 = currentIsHook && !highEnergy ? findByHookStatus(nextPosition, false) : -1;
      if (value4 >= 0) {
        return value4;
      }
      return nextPosition;
    }
    if (!(highEnergy && !currentIsHook) && secondsSinceHook + getPieceDurationSeconds(song, form[nextPosition]) <= maximumHookWait) {
      return nextPosition;
    }
    const nextHook = findByHookStatus(nextPosition, true);
    const loopHook = findByHookStatus(loopStart, true);
    if (nextHook >= 0) {
      return nextHook;
    }
    if (loopHook >= 0) {
      return loopHook;
    }
    return nextPosition;
  }
}

export { MusicSelector, findSongById, isHookAtPosition, musicCatalog, nonCourtMusicCues, pieceAgeLimit }
