// Shared layout and player components. See issues 017, 102.

import { jsx } from 'preact/jsx-runtime'
import { classNames, cssVariables } from './shared/styles.js'
import { MenuFocusLayer, focusHelper10, menuFocus, useGameApp } from './navigation/focus.js'
import { AthletePortrait, RatingBars } from './shared/athletes.js'
import { dunks, tricks } from '../catalog/moves.js'
import { athleteAccent, crewForAthlete, formatHeight, ratingNames } from './shared/ratings.js'
import { perks } from '../catalog/roster.js'
import { FittedMenuText } from './loading.js'
import { ratingKeys } from '../catalog/rules.js'
import { protocolLimit2, protocolText2 } from '../online/protocol.js'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { Fragment } from 'preact'
import { InputGlyph, MenuButton } from './shared/controls.js'

// Render the side-specific panel with its width scaled by the CSS menu unit and place the spotlight background before its children.
const MenuSlab = props => jsx("div", {
  class: classNames("m-slab", `m-slab-${props.side}`, props.class),
  style: cssVariables({
    "--w": `calc(${props.w} * var(--u))`
  }),
  children: [jsx("div", {
    class: "m-slab-bg",
    children: jsx("i", {
      class: "m-slab-spot"
    })
  }), props.children]
});
const sharedHelper1 = value => `a:${value}`;
const sharedHelper2 = values => values.startsWith("a:") ? values.slice(2) : null;
function sharedHelper3(value) {
  const value2 = useGameApp();
  const apply = record => {
    const value4 = value.taken?.(record.id) ?? null;
    const value5 = value.dark?.(record) ?? false;
    return jsx("button", {
      type: "button",
      tabIndex: -1,
      "data-f": value5 ? undefined : sharedHelper1(record.id),
      "data-snd": "none",
      "aria-disabled": value4 !== null ? "true" : undefined,
      "aria-label": record.nick,
      class: classNames("wall-cell", value5 && "dark", value4 === 0 && "gone hot", value4 === 1 && "gone cold", value.ghost === record.id && "ghost"),
      onClick: () => value.onPick(record),
      children: jsx(AthletePortrait, {
        c: record
      })
    }, record.id);
  };
  const value3 = (value.customs?.length ?? 0) + (value.extra ? 1.5 : 0);
  return jsx("div", {
    class: classNames("wall", value.class),
    style: cssVariables({
      "--rows": Math.ceil(value.crews.length / 2) + Math.ceil(value3 / 6)
    }),
    "data-scroll": true,
    "data-look": true,
    "data-wrap": "xy",
    children: [value.crews.map(entry => {
      const items = entry.members.map(item => value2.roster.find(record => record.id === item)).filter(item => item !== undefined);
      return jsx("section", {
        class: classNames("wall-crew", items.every(item => value.dark?.(item)) && "dark"),
        style: cssVariables({
          "--c": entry.colors.primary,
          "--c2": entry.colors.dark
        }),
        children: [jsx("b", {
          class: "wall-name",
          children: entry.name
        }), jsx("div", {
          class: "wall-row",
          children: items.map(apply)
        })]
      }, entry.id);
    }), !!(value.customs?.length || value.extra) && jsx("section", {
      class: "wall-crew own",
      style: cssVariables({
        "--c": "var(--chalk-2)",
        "--c2": "#2a2636"
      }),
      children: [jsx("b", {
        class: "wall-name",
        children: "Yours"
      }), jsx("div", {
        class: "wall-row",
        children: [value.customs?.map(apply), value.extra]
      })]
    })]
  });
}
const sharedHelper4 = value => tricks.find(record => record.id === value)?.name ?? "";
const sharedHelper5 = value => dunks.find(record => record.id === value)?.name ?? "";
const sharedSettings1 = {
  GUARD: "Guard",
  WING: "Wing",
  BIG: "Big"
};
function sharedHelper6(value) {
  const {
    crews: crews2
  } = useGameApp();
  const {
    c: entry
  } = value;
  const entry2 = crewForAthlete(crews2, entry);
  return jsx("div", {
    class: classNames("sheet", value.class),
    style: cssVariables({
      "--c": athleteAccent(crews2, entry)
    }),
    children: [jsx("div", {
      class: "sheet-head",
      children: [jsx("b", {
        children: sharedSettings1[entry.pos]
      }), jsx("b", {
        class: "unit",
        children: formatHeight(entry.body.height)
      }), jsx("b", {
        children: entry.hand === "L" ? "Lefty" : "Righty"
      })]
    }), jsx("p", {
      class: "sheet-who",
      children: [entry.name, jsx("br", {}), jsx("span", {
        children: [entry.id.startsWith("custom-") && "Runs with ", entry2 ? entry2.name : "No crew", entry.from && jsx("i", {
          children: [", ", entry.from]
        })]
      })]
    }), jsx("h3", {
      class: "sheet-stats",
      children: "Stats"
    }), jsx(RatingBars, {
      c: entry,
      than: value.than
    }), jsx("div", {
      class: "sheet-perk",
      children: [jsx("b", {
        children: perks[entry.perk].name
      }), jsx("p", {
        children: perks[entry.perk].text
      })]
    }), jsx("dl", {
      class: "sheet-sig",
      children: [jsx("dt", {
        children: "Trick"
      }), jsx("dd", {
        children: sharedHelper4(entry.sigTrick)
      }), jsx("dt", {
        children: "Dunk"
      }), jsx("dd", {
        children: sharedHelper5(entry.sigDunk)
      })]
    }), value.children]
  });
}
function sharedHelper7(value) {
  return jsx("div", {
    class: classNames("nick", value.class),
    children: [jsx("div", {
      class: "nick-box",
      children: jsx(FittedMenuText, {
        class: "nick-word",
        text: value.c.nick,
        max: value.max ?? 214
      }, value.c.id)
    }), jsx("p", {
      class: "nick-bio",
      children: value.c.bio
    })]
  });
}
function sharedHelper8(value) {
  const apply = (values, second) => Math.round(values.reduce((first, second2) => first + second2.stats[second], 0) / Math.max(1, values.length));
  return jsx("div", {
    class: "tape",
    children: ratingKeys.map(item => {
      const children = apply(value.hot, item);
      const children2 = apply(value.cold, item);
      return jsx("div", {
        class: classNames("tape-row", children > children2 && "l", children2 > children && "r"),
        children: [jsx("b", {
          class: "rl-num",
          children
        }), jsx("em", {
          children: jsx("i", {
            style: cssVariables({
              "--v": children / 99
            })
          })
        }), jsx("span", {
          children: ratingNames[item]
        }), jsx("em", {
          children: jsx("i", {
            style: cssVariables({
              "--v": children2 / 99
            })
          })
        }), jsx("b", {
          class: "rl-num",
          children: children2
        })]
      }, item);
    })
  });
}
function sharedHelper9(values, y, z, w) {
  const index = values.findIndex(record => record.id === y?.crew);
  for (let index2 = 1; index2 <= values.length; index2++) {
    const value = values[(index + z * index2 + values.length * 2) % values.length].members.find(w);
    if (value) {
      return value;
    }
  }
  return null;
}
const sharedTable1 = ["1234567890", "QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM.-'"];
const sharedSettings2 = {
  name: sharedTable1,
  line: [...sharedTable1.slice(0, 3), "ZXCVBNM.,!?"],
  code: [protocolText2.replace(/\d/g, "").slice(0, 9), protocolText2.replace(/\d/g, "").slice(9), protocolText2.replace(/\D/g, "")],
  number: ["123", "456", "789", "0"]
};
const sharedSettings3 = {
  name: /[\p{L}\p{N} .,'’!?&+#-]/u,
  line: /[\p{L}\p{N}\p{P} $€£+=°]/u,
  code: new RegExp(`[${protocolText2}]`),
  number: /\d/
};
// Filter typed and on-screen input by kind, require four valid symbols for room codes and pass trimmed text on confirmation or null on cancellation.
function TextEntryDialog(props) {
  const app = useGameApp();
  focusHelper10();
  const inputKind = props.kind ?? "name";
  const isRoomCode = inputKind === "code";
  const showSpaceKey = inputKind === "name" || inputKind === "line";
  const forceUppercase = props.upper || isRoomCode;
  const maxCharacters = isRoomCode ? protocolLimit2 : props.max;
  const initialValue = useRef(props.value).current;
  const [text, setText] = useState(initialValue);
  const currentTextRef = useRef(text);
  currentTextRef.current = text;
  const [errorCount, setErrorCount] = useState(0);
  const inputRef = useRef(null);
  const filterText = value => [...(forceUppercase ? value.toUpperCase() : value)].filter(item => sharedSettings3[inputKind].test(item)).slice(0, maxCharacters).join("");
  const applyText = value => {
    const value2 = filterText(value);
    currentTextRef.current = value2;
    setText(value2);
    if (inputRef.current) {
      inputRef.current.value = value2;
    }
  };
  const appendKey = value => {
    if ([...currentTextRef.current].length >= maxCharacters) {
      app.audio.ui("error");
      setErrorCount(value5 => value5 + 1);
      return;
    }
    app.audio.ui("toggle");
    const current = currentTextRef.current;
    const value2 = current.at(-1);
    const value3 = current === current.toUpperCase() && (current.match(/\p{Lu}/gu)?.length ?? 0) > 1;
    const value4 = !forceUppercase && !value3 && value2 !== undefined && value2 !== " " && value2 !== "-";
    applyText(currentTextRef.current + (value4 ? value.toLowerCase() : value));
  };
  const deleteLastCharacter = () => {
    if (!currentTextRef.current) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui("back");
    applyText([...currentTextRef.current].slice(0, -1).join(""));
  };
  const canSubmit = isRoomCode ? text.length === protocolLimit2 : props.empty || text.trim().length > 0;
  const submit = () => {
    const values = currentTextRef.current.trim();
    if (isRoomCode ? values.length !== protocolLimit2 : !props.empty && !values) {
      app.audio.ui("error");
      setErrorCount(value => value + 1);
      return;
    }
    app.audio.ui("confirm");
    props.onDone(values);
  };
  const cancel = () => props.onDone(null);
  const openedByTouch = useRef(menuFocus.byTouch).current;
  useLayoutEffect(() => {
    const entry = inputRef.current;
    const apply = () => {
      entry.focus({
        preventScroll: true
      });
      entry.setSelectionRange(entry.value.length, entry.value.length);
    };
    apply();
    const value = setInterval(() => {
      if (document.activeElement !== entry) {
        apply();
      }
    }, 250);
    return () => {
      clearInterval(value);
      entry.blur();
    };
  }, []);
  const submitOnConfirm = app.input.active.kind !== "pad";
  const inputActions = submitOnConfirm ? [{
    a: "back",
    label: "Never mind",
    run: cancel
  }, {
    a: "confirm",
    label: props.ok ?? "Done",
    run: submit
  }] : [{
    a: "back",
    label: "Never mind",
    run: cancel
  }, {
    a: "alt",
    label: "Delete",
    run: deleteLastCharacter
  }, ...(showSpaceKey ? [{
    a: "alt2",
    label: "Space",
    run: () => appendKey(" ")
  }] : []), {
    a: "start",
    label: props.ok ?? "Done",
    run: submit
  }];
  const codeCells = Array.from({
    length: protocolLimit2
  }, (first, second) => text[second] ?? "");
  return jsx(MenuFocusLayer, {
    class: classNames("typing", `typing-${inputKind}`),
    initial: app.input.active.kind === "pad" && !props.value ? `k:${sharedSettings2[inputKind][1][Math.floor(sharedSettings2[inputKind][1].length / 2)]}` : "ok",
    onBack: () => currentTextRef.current && !props.value ? deleteLastCharacter() : cancel(),
    acts: inputActions,
    children: [jsx("input", {
      ref: inputRef,
      type: "text",
      defaultValue: initialValue,
      maxLength: maxCharacters * 2,
      spellcheck: false,
      autocomplete: "off",
      inputMode: openedByTouch ? "none" : undefined,
      "aria-label": props.title,
      onInput: value => applyText(value.target.value),
      onKeyDown: event => {
        if (!(event.key !== "Enter" && event.key !== "Escape")) {
          event.preventDefault();
          if (!event.repeat) {
            if (event.key === "Enter") {
              submit();
            } else {
              app.audio.ui("back");
              cancel();
            }
          }
        }
      }
    }), jsx("div", {
      class: "typing-band",
      children: [jsx("p", {
        children: [props.title, maxCharacters > 32 && jsx("small", {
          children: maxCharacters - [...text].length
        })]
      }), isRoomCode ? jsx("div", {
        class: classNames("typing-cells", errorCount > 0 && "shake"),
        children: codeCells.map((children, index) => jsx("b", {
          class: classNames(children && "full", index === Math.min(text.length, protocolLimit2 - 1) && "at"),
          children
        }, index))
      }, errorCount) : jsx("div", {
        class: classNames("typing-text", maxCharacters > 32 ? "long" : maxCharacters > 16 && "mid", errorCount > 0 && "shake"),
        children: maxCharacters > 32 ? jsx("b", {
          children: [text, jsx("i", {})]
        }) : jsx(Fragment, {
          children: [jsx("b", {
            children: text
          }), jsx("i", {})]
        })
      }, errorCount), jsx("div", {
        class: "typing-keys",
        "data-wrap": "xy",
        children: [sharedSettings2[inputKind].map((item, index) => jsx("div", {
          children: [[...item].map(children => jsx(MenuButton, {
            id: `k:${children}`,
            class: "key",
            snd: "none",
            onClick: () => appendKey(children),
            children
          }, children)), index === 0 && jsx(MenuButton, {
            id: "k:del",
            class: "key wide",
            snd: "none",
            onClick: deleteLastCharacter,
            children: "Delete"
          })]
        }, item)), showSpaceKey && jsx("div", {
          children: jsx(MenuButton, {
            id: "k:space",
            class: "key wide bar",
            snd: "none",
            onClick: () => appendKey(" "),
            children: "Space"
          })
        })]
      }), jsx(MenuButton, {
        id: "ok",
        class: "m-cta typing-ok",
        snd: "none",
        off: !canSubmit,
        onClick: submit,
        children: [jsx(InputGlyph, {
          a: submitOnConfirm ? "confirm" : "start"
        }), props.ok ?? "Done"]
      })]
    })]
  });
}
const sharedTable2 = [110, 112];
const sharedTable3 = [164, 176];
const sharedTable4 = [[0, 316, 140, 14], [1, 344, 112, 14], [2, 288, 112, 14], [3, 316, 84, 14], [8, 184, 108, 9], [9, 236, 108, 9]];
const sharedTable5 = [[6, "M84 40C86 18 100 8 120 8h12c8 0 12 6 12 14v18Z"], [7, "M336 40C334 18 320 8 300 8h-12c-8 0-12 6-12 14v18Z"], [4, "M70 62C78 50 92 46 108 46h40v14H98c-12 0-20 2-28 8Z"], [5, "M350 62C342 50 328 46 312 46h-40v14h50c12 0 20 2 28 8Z"]];
const sharedText1 = "M104 62h212c48 0 72 44 84 118 8 50-6 88-34 88-32 0-44-50-78-54H132c-34 4-46 54-78 54-28 0-42-38-34-88 12-74 36-118 84-118Z";
const sharedText2 = "M-8-28H8v16H-8Z";
const sharedLimit1 = 15;

export { MenuSlab, TextEntryDialog, sharedHelper1, sharedHelper2, sharedHelper3, sharedHelper6, sharedHelper7, sharedHelper8, sharedHelper9, sharedLimit1, sharedTable2, sharedTable3, sharedTable4, sharedTable5, sharedText1, sharedText2 }
