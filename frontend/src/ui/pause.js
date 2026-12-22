// Pause menu, settings and subpages. See issues 095, 019.

import { GameUiContext, MenuFocusLayer, focusHelper10, focusHelper2, focusSettings1, menuFocus, useGameApp, useGameUiContext, useRerenderOnChange } from './navigation/focus.js'
import { jsx } from 'preact/jsx-runtime'
import { actionGlyph, moveGlyph } from './hud/glyphs.js'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { ratingKeys, teamOf } from '../catalog/rules.js'
import { proceduralMusicChoice } from '../audio/synthesis.js'
import { Fragment, render } from 'preact'
import { musicCatalog } from '../audio/playlist.js'
import { dunks, tricks } from '../catalog/moves.js'
import { cameraChoices, distanceChoices } from '../input/bindings.js'
import { teamCaption } from './hud/teams.js'
import { BoxScore } from './hud/statistics.js'

const pauseHelper1 = (...value) => value.filter(Boolean).join(" ");
const pauseHelper2 = value => value;
function pauseHelper3(value) {
  const {
    app
  } = useGameUiContext();
  focusHelper10();
  return jsx("span", {
    class: "m-glyph",
    dangerouslySetInnerHTML: {
      __html: actionGlyph(app, value.a, value.dev ?? app.input.active)
    }
  });
}
function pauseHelper4() {
  focusHelper10();
  useRerenderOnChange(focusSettings1.on);
  const items = focusSettings1.top().filter(item => !item.quiet);
  const apply = value => jsx("button", {
    class: pauseHelper1("m-hint", !value.run && "is-label"),
    tabIndex: -1,
    onClick: () => {
      if (value.run) {
        menuFocus.source = "kbm";
        value.run();
      }
    },
    children: [jsx(pauseHelper3, {
      a: value.a,
      dev: value.dev
    }), value.b && jsx(pauseHelper3, {
      a: value.b,
      dev: value.dev
    }), jsx("span", {
      children: value.label
    })]
  }, value.a);
  return jsx("div", {
    class: "m-hints",
    children: [jsx("div", {
      children: items.filter(item => item.a === "back").map(apply)
    }), jsx("div", {
      children: items.filter(item => item.a !== "back").map(apply)
    })]
  });
}
function pauseHelper5(record) {
  return jsx("button", {
    ref: value => focusHelper2(value, record.onNav ?? null),
    type: "button",
    tabIndex: -1,
    "data-f": record.id,
    "data-snd": record.snd,
    "data-up": record.up,
    "data-down": record.down,
    "aria-disabled": record.off ? "true" : undefined,
    "aria-label": record.label,
    class: record.class ?? "m-btn",
    style: record.style,
    onClick: () => {
      if (!record.off) {
        record.onClick();
      }
    },
    children: record.children
  });
}
// Advance one choice per click or direction, clamp at the ends when wrapping is disabled and emit the stored value only when the index changes.
function OptionRow(props) {
  const {
    app
  } = useGameUiContext();
  const selectedIndex = Math.max(0, props.options.findIndex(item => item.v === props.value));
  const stepSelection = value => {
    if (props.off) {
      app.audio.ui("error");
      return;
    }
    const length = props.options.length;
    const value2 = props.wrap === false ? Math.min(length - 1, Math.max(0, selectedIndex + value)) : (selectedIndex + value + length) % length;
    if (value2 !== selectedIndex) {
      app.audio.ui("toggle");
      props.onChange(props.options[value2].v);
    }
  };
  return jsx(pauseHelper5, {
    id: props.id,
    class: pauseHelper1("m-row m-opt", props.off && "is-off"),
    snd: "none",
    onClick: () => stepSelection(1),
    onNav: value => value === "left" ? (stepSelection(-1), true) : value === "right" ? (stepSelection(1), true) : false,
    children: [jsx("span", {
      class: "m-opt-k",
      children: [props.label, props.note && jsx("small", {
        children: props.note
      })]
    }), jsx("span", {
      class: "m-opt-v",
      children: [jsx("i", {
        class: "m-arrow l",
        onClick: value => {
          value.stopPropagation();
          stepSelection(-1);
        }
      }), jsx("b", {
        children: props.options[selectedIndex].label
      }, selectedIndex), jsx("i", {
        class: "m-arrow r"
      })]
    })]
  });
}
const pauseTable1 = [{
  v: false,
  label: "Off"
}, {
  v: true,
  label: "On"
}];
// Snap pointer and navigation input to steps from the minimum, double the step on repeat and apply any cap before comparing the value rounded to four decimal places.
function SliderRow(props) {
  const {
    app
  } = useGameUiContext();
  const trackRef = useRef(null);
  const latestPropsRef = useRef(props);
  latestPropsRef.current = props;
  const commitSliderValue = (first, second = false) => {
    const entry = latestPropsRef.current;
    const minValue = Math.min(entry.max, Math.max(entry.min, Math.round((first - entry.min) / entry.step) * entry.step + entry.min));
    const value = Number(Math.min(minValue, entry.cap ?? entry.max).toFixed(4));
    if (value === entry.value) {
      if (minValue > value && !second) {
        app.audio.ui("error");
      }
      return;
    }
    if (!second) {
      app.audio.ui("move");
    }
    entry.onChange(value);
  };
  const updateFromPointer = event => {
    const boundingClientRect = trackRef.current.getBoundingClientRect();
    commitSliderValue(props.min + (event.clientX - boundingClientRect.left) / boundingClientRect.width * (props.max - props.min), event.type === "pointermove");
  };
  const positionFraction = (props.value - props.min) / (props.max - props.min);
  return jsx(pauseHelper5, {
    id: props.id,
    class: pauseHelper1("m-row m-range", props.class),
    snd: "none",
    onClick: () => {},
    onNav: (first, second) => first !== "left" && first !== "right" ? false : (commitSliderValue(latestPropsRef.current.value + (first === "left" ? -1 : 1) * props.step * (second.repeat ? 2 : 1)), true),
    children: [jsx("span", {
      class: "m-opt-k",
      children: [props.label, props.note && jsx("small", {
        children: props.note
      })]
    }), jsx("span", {
      class: "m-track",
      ref: trackRef,
      style: pauseHelper2({
        "--k": positionFraction
      }),
      onPointerDown: value => {
        value.currentTarget.setPointerCapture(value.pointerId);
        updateFromPointer(value);
      },
      onPointerMove: input => {
        if (input.buttons) {
          updateFromPointer(input);
        }
      },
      children: jsx("i", {})
    }), jsx("span", {
      class: "m-range-v rl-num",
      children: props.show ? props.show(props.value) : props.value
    })]
  });
}
function pauseHelper6(entry) {
  return jsx("div", {
    class: pauseHelper1("m-tabs", entry.class),
    role: "tablist",
    children: [jsx(pauseHelper3, {
      a: "tabL"
    }), entry.items.map(item => jsx("button", {
      type: "button",
      tabIndex: -1,
      role: "tab",
      "aria-selected": item.v === entry.value,
      class: pauseHelper1("m-tab", item.v === entry.value && "on"),
      onClick: () => entry.onChange(item.v),
      children: item.label
    }, item.v)), jsx(pauseHelper3, {
      a: "tabR"
    })]
  });
}
const pauseHelper7 = (values, y, z) => values[(Math.max(0, values.indexOf(y)) + z + values.length) % values.length];
const pauseSettings1 = {
  shoot: "Shooting",
  deep: "Long shots",
  handle: "Dribbling",
  dish: "Passing",
  dunk: "Dunking",
  speed: "Speed",
  lock: "Defense",
  swat: "Blocking",
  glass: "Rebounds",
  power: "Strength"
};
const pauseHelper8 = (first, second) => first.find(record => record.id === second?.crew);
const pauseHelper9 = (first, record) => (record.id.startsWith("custom-") ? undefined : pauseHelper8(first, record))?.colors.primary ?? record.look.top.accent;
const pauseHelper10 = value => `${value.toFixed(2)} m`;
// Show a silhouette with up to two initials when the portrait is absent or failed, remembering the failed source so a replacement can load.
function AthletePortrait(props) {
  const portraitSrc = useGameApp().portrait(props.c.id);
  const [failedSrc, setFailedSrc] = useState("");
  const showImage = portraitSrc && failedSrc !== portraitSrc;
  return jsx("span", {
    class: pauseHelper1("m-face", props.class, !showImage && "is-blank"),
    children: showImage ? jsx("img", {
      src: portraitSrc,
      alt: "",
      draggable: false,
      decoding: "async",
      onError: () => setFailedSrc(portraitSrc)
    }) : jsx("svg", {
      viewBox: "0 0 128 160",
      preserveAspectRatio: "xMidYMax meet",
      "aria-hidden": "true",
      children: [jsx("path", {
        class: "b",
        d: "M64 34c-15 0-25 11-25 29 0 12 4 22 10 28l-1 12C26 109 10 118 6 160h116c-4-42-20-51-42-57l-1-12c6-6 10-16 10-28 0-18-10-29-25-29Z"
      }), jsx("path", {
        class: "r",
        d: "M39 63c0-18 10-29 25-29-12 3-20 13-20 29 0 12 3 22 9 28l-1 15c-23 6-36 16-40 54H6c4-42 20-51 42-57l1-12c-6-6-10-16-10-28Z"
      }), jsx("text", {
        x: "66",
        y: "146",
        children: props.c.nick.split(/\s+/).map(item => item[0]).join("").slice(0, 2)
      })]
    })
  });
}
function pauseHelper11(value) {
  return jsx("div", {
    class: pauseHelper1("m-bars", value.class),
    children: ratingKeys.map(item => {
      const children = value.c.stats[item];
      return jsx("div", {
        class: pauseHelper1("m-bar", children >= 90 && "hi", children < 45 && "lo"),
        children: [jsx("span", {
          children: pauseSettings1[item]
        }), jsx("em", {
          style: pauseHelper2({
            "--v": children / 99,
            ...(value.than ? {
              "--t": value.than.stats[item] / 99
            } : {})
          }),
          children: [jsx("i", {}), value.than && jsx("u", {})]
        }), jsx("b", {
          class: "rl-num",
          children
        })]
      }, item);
    })
  });
}
function pauseHelper12(value) {
  const ref = useRef(null);
  const ref2 = useRef(0);
  useEffect(() => {
    const current = ref2.current;
    const now = performance.now();
    let result = 0;
    const apply = value2 => {
      const minValue = Math.min(1, (value2 - now) / (value.ms ?? 260));
      const rounded = Math.round(current + (value.v - current) * (1 - (1 - minValue) ** 3));
      if (ref.current) {
        ref.current.textContent = String(rounded);
      }
      ref2.current = rounded;
      if (minValue < 1) {
        result = requestAnimationFrame(apply);
      }
    };
    result = requestAnimationFrame(apply);
    return () => cancelAnimationFrame(result);
  }, [value.v]);
  return jsx("span", {
    class: "rl-num",
    ref,
    children: value.v
  });
}
function pauseHelper13(value) {
  return jsx(MenuFocusLayer, {
    class: "ask",
    initial: "no",
    onBack: value.onNo,
    acts: [{
      a: "back",
      label: value.no,
      run: value.onNo
    }, {
      a: "confirm",
      label: "Select"
    }],
    children: jsx("div", {
      class: "ask-box",
      children: [jsx("h2", {
        class: "m-title",
        children: value.title
      }), jsx("p", {
        class: "m-copy",
        children: value.text
      }), jsx("div", {
        class: "ask-go",
        children: [jsx(pauseHelper5, {
          id: "no",
          snd: "back",
          onClick: value.onNo,
          children: value.no
        }), jsx(pauseHelper5, {
          id: "yes",
          class: "m-btn bad",
          onClick: value.onYes,
          children: value.yes
        })]
      })]
    })
  });
}
const pauseHelper14 = (first, second) => Math.max(second, .95 / Math.abs(first) ** .9);
// Render each choice as a button keyed by its focus ID and retain the last selected position for the lamp when no item matches.
function WordMenu(props) {
  const minEdgeOpacity = props.floor ?? .16;
  const lastIndexRef = useRef(0);
  const selectedIndex = props.items.findIndex(record => record.id === props.at);
  if (selectedIndex >= 0) {
    lastIndexRef.current = selectedIndex;
  }
  const lampIndex = Math.min(lastIndexRef.current, props.items.length - 1);
  return jsx("nav", {
    class: pauseHelper1("words", selectedIndex < 0 && "idle", props.below && "below", props.class),
    "data-wrap": "y",
    "data-look": props.look ? "" : undefined,
    style: pauseHelper2({
      "--at": lampIndex,
      "--of": props.items.length,
      "--size": props.size ?? 146
    }),
    children: [jsx("span", {
      class: "words-lamp",
      "aria-hidden": "true"
    }), props.items.map((record, index) => {
      const value = index - lampIndex;
      const value2 = value === 0 && selectedIndex >= 0 && !!(record.line || record.note);
      return jsx("button", {
        type: "button",
        tabIndex: -1,
        "data-f": record.id,
        class: pauseHelper1("word", record.off && "off", value2 && "told"),
        "aria-disabled": record.off ? "true" : undefined,
        style: pauseHelper2({
          "--over": value > 0 ? pauseHelper14(value, minEdgeOpacity) : .1,
          "--under": value < 0 ? pauseHelper14(value, minEdgeOpacity) : 0
        }),
        onClick: () => {
          if (!record.off) {
            props.onPick(record.id);
          }
        },
        children: [jsx("span", {
          "data-t": record.word,
          children: record.word
        }), jsx("b", {
          "aria-hidden": "true",
          children: record.word
        }), value2 ? jsx("em", {
          children: [record.line, record.note && jsx("small", {
            children: record.note
          })]
        }) : record.pin && record.note && jsx("em", {
          class: "word-pin",
          children: jsx("small", {
            children: record.note
          })
        })]
      }, record.id);
    })]
  });
}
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
  useRerenderOnChange(value => songs?.onChange(value) ?? (() => {}));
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
    class: pauseHelper1("song", `is-${props.show}`, props.at && `at-${props.at}`),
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
const pauseHelper15 = value => value.replace(/^https:\/\//, "").replace(/\/$/, "");
const pauseSettings2 = {
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC0 1.0": "https://creativecommons.org/publicdomain/zero/1.0/"
};
const pauseHelper16 = value => jsx("a", {
  href: value.to,
  target: "_blank",
  rel: "noopener noreferrer",
  children: pauseHelper15(value.to)
});
// Show each track title, preferred credit or fallback artist, licence and source link in catalogue order, then link the CC BY 4.0 and CC0 1.0 terms.
function MusicCredits() {
  return jsx(Fragment, {
    children: [jsx("ul", {
      class: "records",
      children: musicCatalog.map(record => jsx("li", {
        "data-f": `by-${record.id}`,
        "data-snd": "none",
        children: [jsx("b", {
          children: record.title
        }), jsx("span", {
          children: [record.credit ?? record.by, ", ", record.licence]
        }), jsx(pauseHelper16, {
          to: record.page
        })]
      }, record.id))
    }), jsx("p", {
      class: "records-terms",
      children: [jsx("span", {
        children: "All of them were cut and mixed for the game."
      }), ["CC BY 4.0", "CC0 1.0"].map(item => jsx("span", {
        children: [item, ": ", jsx(pauseHelper16, {
          to: pauseSettings2[item]
        })]
      }, item))]
    })]
  });
}
const pauseActions = {
  settings: null
};
const pauseHelper17 = (first, second) => tricks.filter(athlete => athlete.dir === first && athlete.turbo === second).map(entry => entry.name);
const pauseHelper18 = value => jsx("span", {
  class: "mv-keys",
  dangerouslySetInnerHTML: {
    __html: value.k.map(item => actionGlyph(value.app, item)).join("<i>+</i>")
  }
});
const pauseHelper19 = value => jsx("div", {
  class: `mv-way mv-${value.at}`,
  children: [jsx("small", {
    children: value.to
  }), pauseHelper17(value.dir, false).map(children => jsx("b", {
    children
  }, children)), pauseHelper17(value.dir, true).map(children => jsx("b", {
    class: "is-big",
    children
  }, children))]
});
const pauseTable2 = [[["shoot"], "Shoot", "Hold. Let go at the top."], [["shoot"], "Pump fake", "Just a tap. They jump, you stay."], [["turbo", "shoot"], "Dunk", "Running at the rim. Hold it to show off."], [["pass"], "Pass", "Goes where you point."], [["lob"], "Lob", "For whoever is up at the rim."], [["stance"], "Shield", "Your back between them and the ball."], [["lights"], "Special", "With a full tube."], [["next"], "Next special", "Five to pick from. The sign shows yours."]];
const pauseTable3 = [[["shoot"], "Block, rebound", "Go up with the ball, not after it."], [["trick"], "Steal", "Not into a trick. You will fall over."], [["stance"], "Stance", "Stay in front. Harder to shake."], [["lob"], "Shove", "Legal. Miss and you stumble."], [["pass"], "Switch", "To whoever is nearest the ball."], [["pass"], "Call for it", "When a teammate has it."], [["lob"], "Cut", "Go to the rim, ask for the lob."]];
function pauseHelper20(value) {
  const entry = tricks.find(record => record.id === value.who?.sigTrick);
  const entry2 = dunks.find(record => record.id === value.who?.sigDunk);
  const apply = (children, items) => jsx("div", {
    class: "mv-list",
    children: [jsx("h3", {
      children
    }), items.map(([item, children2, children3]) => jsx("div", {
      class: "mv-row",
      children: [jsx(pauseHelper18, {
        app: value.app,
        k: item
      }), jsx("b", {
        children: children2
      }), jsx("span", {
        children: children3
      })]
    }, children2))]
  });
  return jsx("div", {
    class: "mv",
    children: [jsx("div", {
      class: "mv-tricks",
      children: [jsx("div", {
        class: "mv-hub",
        children: [jsx(pauseHelper18, {
          app: value.app,
          k: ["trick"]
        }), jsx("span", {
          class: "mv-plus",
          dangerouslySetInnerHTML: {
            __html: `<i>+</i>${moveGlyph(value.app)}`
          }
        })]
      }), jsx(pauseHelper19, {
        at: "up",
        to: "At the rim",
        dir: "forward"
      }), jsx(pauseHelper19, {
        at: "left",
        to: "To the side",
        dir: "side"
      }), jsx(pauseHelper19, {
        at: "down",
        to: "Away",
        dir: "back"
      }), jsx(pauseHelper19, {
        at: "right",
        to: "Nothing held",
        dir: "neutral"
      }), jsx("p", {
        class: "mv-note",
        children: [jsx(pauseHelper18, {
          app: value.app,
          k: ["turbo"]
        }), " for the ones in color. Never the same one twice in a row."]
      }), entry && jsx("p", {
        class: "mv-sig",
        children: [jsx("em", {
          class: "rl-tag",
          children: value.who.nick
        }), jsx("span", {
          children: ["Two tricks, then turbo and nothing held", jsx("b", {
            children: entry.name
          })]
        }), entry2 && jsx("span", {
          children: ["Hold the dunk all the way", jsx("b", {
            children: entry2.name
          })]
        })]
      })]
    }), apply("With the ball", pauseTable2), apply("Without it", pauseTable3)]
  });
}
// Provide the app to the pause and results subtrees mounted in their own Preact hosts without carrying over menu navigation or flow state.
const MatchOverlayProvider = props => jsx(GameUiContext.Provider, {
  value: {
    app: props.app
  },
  children: props.children
});
function pauseHelper21(current) {
  const ref = useRef(null);
  const ref2 = useRef(current);
  ref2.current = current;
  useLayoutEffect(() => {
    const value = menuFocus.push(ref.current, {
      initial: current.initial,
      onBack: () => ref2.current.onBack?.(),
      onAction: value2 => ref2.current.onAction?.(value2) ?? false,
      onFocus: (first, second) => {
        const boundingClientRect = second.getBoundingClientRect();
        ref.current?.style.setProperty("--spot", `${Math.round(boundingClientRect.top + boundingClientRect.height / 2)}px`);
        ref2.current.onFocus?.(first, second);
      },
      raw: value2 => ref2.current.raw?.(value2) ?? false
    });
    ref2.current.handle?.(value);
    return () => value.pop();
  }, []);
  return jsx("div", {
    ref,
    class: `hs-layer ${current.class}`,
    style: current.style,
    children: current.children
  });
}
const pauseHelper22 = value => value === "box" || value === "moves" || value === "settings";
const pauseText1 = "You looked away";
function pauseHelper23(value) {
  const values = value.match?.setup?.humans ?? [];
  const value2 = value.input.devices();
  const entry = values.find(item => value2.find(record => record.id === item.device)?.connected === false);
  if (entry) {
    if (values.length > 1) {
      return `${entry.name} lost the pad`;
    }
    return "The pad went dark";
  }
  if (document.hidden || !document.hasFocus()) {
    return pauseText1;
  }
  const entry2 = values.length > 1 ? values.find(item => item.device === value.input.active.id) : null;
  if (entry2) {
    return `${entry2.name} called time`;
  }
  return "Hold that thought";
}
const pauseHelper24 = value => `${Math.round(value * 100)}`;
const pauseTable4 = [{
  v: "off",
  label: "Off"
}, {
  v: "some",
  label: "Some"
}, {
  v: "plenty",
  label: "Plenty"
}];
function pauseHelper25(value) {
  const {
    app
  } = value;
  const settings = app.profile.settings;
  const apply = value2 => app.updateSettings(value2);
  return jsx("div", {
    class: "m-rows ps-quick",
    "data-wrap": "y",
    children: [jsx(SliderRow, {
      id: "set-music",
      label: "Music",
      value: settings.volumes.music,
      min: 0,
      max: 1,
      step: .05,
      show: pauseHelper24,
      onChange: music => apply({
        volumes: {
          ...settings.volumes,
          music
        }
      })
    }), jsx(ChooseMusic, {}), jsx(SliderRow, {
      id: "set-sfx",
      label: "Court sounds",
      value: settings.volumes.sfx,
      min: 0,
      max: 1,
      step: .05,
      show: pauseHelper24,
      onChange: sfx => apply({
        volumes: {
          ...settings.volumes,
          sfx
        }
      })
    }), jsx(OptionRow, {
      id: "set-camera",
      label: "Camera",
      value: settings.camera,
      options: cameraChoices,
      onChange: camera => apply({
        camera
      })
    }), jsx(OptionRow, {
      id: "set-distance",
      label: "Camera distance",
      value: settings.cameraDistance,
      options: distanceChoices,
      wrap: false,
      onChange: cameraDistance => apply({
        cameraDistance
      })
    }), jsx(SliderRow, {
      id: "set-shake",
      label: "Camera shake",
      value: settings.shake,
      min: 0,
      max: 1,
      step: .1,
      show: pauseHelper24,
      onChange: shake => apply({
        shake
      })
    }), jsx(OptionRow, {
      id: "set-meter",
      label: "Release ring",
      value: settings.shotMeter,
      options: pauseTable1,
      onChange: shotMeter2 => apply({
        shotMeter: shotMeter2
      })
    }), jsx(OptionRow, {
      id: "set-tags",
      label: "Names overhead",
      value: settings.nameTags,
      options: pauseTable1,
      onChange: nameTags => apply({
        nameTags
      })
    }), jsx(OptionRow, {
      id: "set-hints",
      label: "Hints",
      value: settings.hints,
      options: pauseTable1,
      onChange: hints => apply({
        hints
      })
    }), jsx(OptionRow, {
      id: "set-trash",
      label: "Trash talk",
      value: settings.trash,
      options: pauseTable4,
      onChange: trash => apply({
        trash
      })
    }), jsx(SliderRow, {
      id: "set-size",
      label: "Scoreboard size",
      value: settings.hudScale,
      min: .85,
      max: 1.5,
      step: .05,
      show: pauseHelper24,
      onChange: hudScale => apply({
        hudScale
      })
    }), pauseActions.settings && jsx("div", {
      class: "m-rows-end",
      children: jsx(pauseHelper5, {
        id: "set-all",
        onClick: () => pauseActions.settings?.(),
        children: "Everything else"
      })
    })]
  });
}
function pauseHelper26({
  app,
  v: context,
  online: value,
  why: value2,
  colors
}) {
  useRerenderOnChange(value8 => app.onChange(value8));
  useRerenderOnChange(value8 => app.input.onChange(value8));
  const [at, setValue] = useState("resume");
  const [value3, setValue2] = useState(null);
  const [value4, setValue3] = useState(false);
  const [value5, setValue4] = useState("");
  const ref = useRef(null);
  const ref2 = useRef(false);
  const view = context.view;
  const value6 = app.match?.mode ?? "quick";
  const value7 = context.localAthletes[0] ?? -1;
  const items = [{
    id: "resume",
    word: value ? "Back in" : "Play on"
  }, {
    id: "box",
    word: "Box score"
  }, {
    id: "moves",
    word: "Moves"
  }, {
    id: "settings",
    word: "Settings"
  }, ...(app.match?.setup && value6 !== "tutorial" ? [{
    id: "restart",
    word: "Start over"
  }] : []), ...(value && app.net.lobby?.hostId === app.net.you ? [{
    id: "recall",
    word: "The lobby"
  }] : []), {
    id: "quit",
    word: value6 === "tutorial" ? "Skip class" : "Walk off"
  }];
  useLayoutEffect(() => {
    if (!(!ref2.current || value3 !== "settings")) {
      ref2.current = false;
      ref.current?.focus("set-music");
    }
  }, [value3]);
  const apply = () => app.pause(false);
  const onPick = value8 => {
    if (value8 === "resume") {
      apply();
    } else {
      if (pauseHelper22(value8)) {
        setValue2(value8);
        if (value8 === "settings") {
          if (value3 === value8) {
            ref.current?.focus("set-music");
          } else {
            ref2.current = true;
          }
        }
      } else {
        if (value5 !== value8) {
          setValue4(value8);
          setValue2(null);
        } else {
          if (value8 === "restart") {
            app.restart();
          } else {
            if (value8 === "recall") {
              app.net.send({
                t: "toLobby"
              });
              apply();
            } else {
              app.quit();
            }
          }
        }
      }
    }
  };
  const children = value5 ? value5 === "recall" ? "Once more and it never happened." : value ? "Once more and you are gone." : `Once more and ${view.score[0]}–${view.score[1]} never happened.` : at === "restart" ? "Same six, same court." : at === "recall" ? "Everybody. New crews, new rules." : at === "quit" ? value ? value7 >= 0 ? "The CPU takes your spot." : "Back to the menu." : value6 === "circuit" ? "The block stays theirs." : "Back to the menu." : "";
  const apply2 = (x, y, z) => jsx("span", {
    class: "hs-hint",
    children: [jsx("span", {
      dangerouslySetInnerHTML: {
        __html: actionGlyph(app, x) + (z ? actionGlyph(app, z) : "")
      }
    }), y]
  });
  return jsx(pauseHelper21, {
    class: `ps${value ? " is-online" : ""}${value3 ? " has-page" : ""}${value4 ? " is-inside" : ""}`,
    initial: "resume",
    handle: current => {
      ref.current = current;
    },
    style: {
      "--edge": `var(--t${value7 >= 0 ? teamOf(value7) : 0})`
    },
    onBack: () => {
      if (value4) {
        ref.current?.focus("settings");
      } else {
        apply();
      }
    },
    onAction: value8 => value8 !== "start" ? false : (apply(), true),
    onFocus: value8 => {
      setValue3(value8.startsWith("set-"));
      if (!value8.startsWith("set-")) {
        setValue(value8);
        setValue4("");
        if (!menuFocus.byPointer) {
          setValue2(pauseHelper22(value8) ? value8 : null);
        }
      }
    },
    children: [jsx("div", {
      class: "ps-shade",
      onClick: () => {
        if (value2 === pauseText1 && !value3) {
          apply();
        }
      }
    }), jsx("div", {
      class: "hs-slab",
      children: jsx("i", {})
    }), jsx("header", {
      class: "ps-head",
      children: [jsx("h2", {
        class: "rl-tag",
        children: value ? "The game goes on" : value2 === pauseText1 ? "You looked away. Click the court to play on" : value2
      }), value ? jsx("p", {
        children: value7 >= 0 ? "Stay a little longer and the CPU runs for you." : "You are only watching. Take your time."
      }) : !context.cfg.rules.practice && jsx("p", {
        children: [teamCaption(app, context.cfg, 0), " ", jsx("b", {
          children: view.score[0]
        }), ", ", teamCaption(app, context.cfg, 1), " ", jsx("b", {
          children: view.score[1]
        })]
      })]
    }), jsx(WordMenu, {
      class: "ps-words",
      items,
      at,
      size: value ? 98 : 120,
      onPick
    }), jsx("p", {
      class: `ps-line ${value5 ? "is-sure" : ""}`,
      children
    }), jsx("footer", {
      class: "hs-hints",
      children: value4 ? jsx(Fragment, {
        children: [apply2("left", "Change", "right"), apply2("back", "Done")]
      }) : jsx(Fragment, {
        children: [apply2("confirm", value5 ? "Do it" : "Select"), apply2("back", value ? "Back in" : "Play on")]
      })
    }), value3 && jsx("section", {
      class: `ps-page ps-${value3}`,
      children: value3 === "box" ? jsx(BoxScore, {
        app,
        cfg: context.cfg,
        s: view,
        colors
      }) : value3 === "moves" ? jsx(pauseHelper20, {
        app,
        who: value7 >= 0 ? context.cfg.athletes[value7] : null
      }) : jsx(pauseHelper25, {
        app
      })
    }, value3), jsx(NowPlaying, {
      show: "on"
    })]
  });
}
class PauseController1 {
  constructor(host, env) {
    this.host = host;
    this.env = env;
  }
  props = null;
  age = 0;
  get open() {
    return this.props !== null;
  }
  show(first, colors) {
    const {
      app
    } = this.env;
    this.props = {
      app,
      v: first,
      online: app.match?.mode === "online",
      why: pauseHelper23(app),
      colors
    };
    this.draw();
  }
  hide() {
    if (this.props) {
      this.props = null;
      render(null, this.host);
    }
  }
  update(age) {
    if (!(!this.props?.online || (this.age += age) < .25)) {
      this.age = 0;
      this.draw();
    }
  }
  draw() {
    if (this.props) {
      render(jsx(MatchOverlayProvider, {
        app: this.env.app,
        children: jsx(pauseHelper26, {
          ...this.props
        })
      }), this.host);
    }
  }
}

export { AthletePortrait, MatchOverlayProvider, MusicCredits, NowPlaying, OptionRow, PauseController1, SliderRow, WordMenu, pauseActions, pauseHelper1, pauseHelper10, pauseHelper11, pauseHelper12, pauseHelper13, pauseHelper2, pauseHelper21, pauseHelper3, pauseHelper4, pauseHelper5, pauseHelper6, pauseHelper7, pauseHelper8, pauseHelper9, pauseSettings1, pauseTable1 }
