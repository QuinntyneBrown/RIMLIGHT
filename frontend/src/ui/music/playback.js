// Pause menu, settings and subpages. See issues 095, 019.

import { useChangeSubscription, useGameApp } from '../navigation/focus.js'
import { useEffect, useRef, useState } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'
import { classNames } from '../shared/styles.js'
import { proceduralMusicChoice } from '../../audio/synthesis.js'
import { OptionRow } from '../shared/options.js'

function usePlayback() {
  const {
    audio,
    profile
  } = useGameApp();
  const {
    songs
  } = audio;
  const {
    master,
    music
  } = profile.settings.volumes;
  useChangeSubscription(value => songs?.onChange(value) ?? (() => {}));
  return {
    songs,
    off: !audio.unlocked || !master || !music
  };
}
const songLabelMilliseconds = 7e3;
const suppressedSongScreens = new Set(["draft", "courts", "circuitStart", "locker", "lobby"]);
function NowPlaying(props) {
  const {
    songs,
    off
  } = usePlayback();
  const record = (off ? null : props.show === "next" ? songs?.next : songs?.now) ?? null;
  const ref = useRef(record);
  const [value, setValue] = useState(false);
  useEffect(() => {
    if (record === ref.current) {
      return;
    }
    ref.current = record;
    setValue(true);
    const value2 = setTimeout(() => setValue(false), songLabelMilliseconds);
    return () => clearTimeout(value2);
  }, [record]);
  if (!record || props.show === "new" && !value || suppressedSongScreens.has(props.at ?? "")) {
    return null;
  }
  return jsx("div", {
    class: classNames("song", `is-${props.show}`, props.at && `at-${props.at}`),
    children: [jsx("i", {}), jsx("b", {
      class: "rl-tag",
      children: record.title
    }), jsx("span", {
      children: record.by
    })]
  }, record.id);
}
function ChooseMusic() {
  const {
    songs,
    off
  } = usePlayback();
  const [value, setValue] = useState(false);
  if (!songs) {
    return null;
  }
  const {
    choice,
    now
  } = songs;
  const value2 = choice ?? (value || off ? "" : now?.id ?? proceduralMusicChoice);
  const value3 = songs.list.find(record => record.id === value2);
  const options2 = [...songs.list.map(record => ({
    v: record.id,
    label: record.title
  })), {
    v: proceduralMusicChoice,
    label: "House beats"
  }, {
    v: "",
    label: "The DJ picks"
  }];
  const note = off ? "The music is off." : value3 ? choice ? value3.by : `DJ's pick: ${value3.by}` : value2 ? "Cooked on the spot. No label." : "Two or three records for every court.";
  return jsx(OptionRow, {
    id: "set-song",
    label: "Song",
    note,
    value: value2,
    options: options2,
    onChange: value4 => {
      setValue(!value4);
      songs.choose(value4 || null);
    }
  });
}

export { ChooseMusic, NowPlaying }
