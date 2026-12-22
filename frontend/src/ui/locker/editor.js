// Editor history, validation and save controls. See issues 103, 104.

import { appearanceHelper1, appearanceHelper10, appearanceHelper11, appearanceHelper15, appearanceHelper16, appearanceHelper2, appearanceHelper3, appearanceHelper5, appearanceHelper7, appearanceHelper9, appearanceResult1, appearanceTable5, appearanceTable7, appearanceTable8, appearanceTable9 } from '../../locker/appearance.js'
import { beltItems, bodyBounds, featureBounds, maxAccessories, pins, positions, proportionBounds, ratingBounds, ratingBudget, secondaryAccessories, signatureTricks, textLimits, validateAthlete } from '../../catalog/validation.js'
import { MenuFocusLayer, focusHelper11, useGameApp, useGameUiContext } from '../navigation/focus.js'
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import { rosterHelper1 } from './roster.js'
import { cycleSelection } from '../shared/tabs.js'
import { jsx } from 'preact/jsx-runtime'
import { controlsHelper1, controlsHelper11, controlsHelper2, controlsHelper4, controlsHelper6, controlsHelper7 } from './controls.js'
import { OptionRow, SliderRow } from '../shared/options.js'
import { athleteAccent, formatHeight, ratingNames } from '../shared/ratings.js'
import { Fragment } from 'preact'
import { classNames, cssVariables } from '../shared/styles.js'
import { ratingKeys } from '../../catalog/rules.js'
import { AnimatedCount } from '../shared/counter.js'
import { dunks, emotes, tricks } from '../../catalog/moves.js'
import { MenuButton } from '../shared/controls.js'
import { perkIds, perks } from '../../catalog/roster.js'
import { MenuSlab, TextEntryDialog } from '../shared.js'
import { FittedMenuText } from '../loading.js'
import { iconsHelper1 } from '../icons.js'
import { ConfirmDialog } from '../shared/confirmation.js'

const editorTable1 = [{
  v: "body",
  label: "Body"
}, {
  v: "skin",
  label: "Skin"
}, {
  v: "face",
  label: "Face"
}, {
  v: "hair",
  label: "Hair"
}, {
  v: "top",
  label: "Top"
}, {
  v: "bottom",
  label: "Bottoms"
}, {
  v: "shoes",
  label: "Shoes"
}, {
  v: "extras",
  label: "Extras"
}, {
  v: "skills",
  label: "Skills"
}, {
  v: "moves",
  label: "Moves"
}, {
  v: "name",
  label: "Name"
}];
const editorSettings1 = {
  body: "height",
  skin: "skin",
  face: "head",
  hair: "hair",
  top: "type",
  bottom: "type",
  shoes: "type",
  extras: "x:head",
  skills: "kind",
  moves: "perk",
  name: "nick"
};
const editorObject1 = new Set(["skin", "lines", "freckles", "moles", "scar", "paint", "paintc", "x:head", "x:eyes", "x:ears", "x:neck"]);
const editorHelper1 = (first, second) => first === "shoes" ? "feet" : first === "face" || first === "hair" || first === "name" && second !== "crew" || editorObject1.has(second) ? "face" : undefined;
const editorSettings2 = {
  v: undefined,
  label: "Nothing"
};
const editorTable2 = [editorSettings2, ...appearanceHelper2(beltItems, {
  counter: "Click counter",
  chalk: "Chalk bag",
  postbag: "Mail bag",
  spoon: "Wooden spoon",
  mug: "Tin mug",
  kitetail: "Kite tail",
  chain: "Wallet chain",
  label: "A sticker"
})];
const editorTable3 = [editorSettings2, ...appearanceHelper2(pins, {
  pass: "A pass"
})];
const editorSettings3 = {
  nick: {
    title: "What do they shout?",
    max: textLimits.nick,
    kind: "name",
    upper: true
  },
  name: {
    title: "The name on the door",
    max: textLimits.name,
    kind: "name"
  },
  from: {
    title: "From where?",
    max: textLimits.from,
    kind: "name"
  },
  quote: {
    title: "Last words before tip-off",
    max: textLimits.quote,
    kind: "line"
  },
  bio: {
    title: "What people tell each other",
    max: textLimits.bio,
    kind: "line"
  },
  number: {
    title: "Number",
    max: 2,
    kind: "number",
    empty: true
  },
  text: {
    title: "Across the chest",
    max: textLimits.jersey,
    kind: "name",
    upper: true,
    empty: true
  },
  tape: {
    title: "In marker",
    max: textLimits.tape,
    kind: "name",
    upper: true,
    empty: true
  }
};
function editorHelper2(record) {
  const {
    nav
  } = useGameUiContext();
  const app = useGameApp();
  const value = useMemo(() => app.profile.customs.find(record2 => record2.id === record.id) ?? appearanceHelper15(appearanceHelper5(), app.profile.customs), []);
  const [value2, setValue] = useState(value);
  const ref = useRef(value2);
  ref.current = value2;
  const [sec, setValue2] = useState("body");
  const [value3, setValue3] = useState("height");
  const [style, setValue4] = useState(null);
  const [value4, onText] = useState(null);
  const [value5, setValue5] = useState(null);
  const [value6, setValue6] = useState(false);
  const [value7, setValue7] = useState(false);
  const [children, setValue8] = useState("");
  const ref2 = useRef([]);
  const ref3 = useRef(null);
  const focus = useMemo(() => style && style !== value2.look.hair.style ? {
    ...value2,
    look: {
      ...value2.look,
      hair: {
        ...value2.look.hair,
        style
      }
    }
  } : value2, [value2, style]);
  const at = editorHelper1(sec, value3);
  focusHelper11("select", {
    focus,
    at,
    clip: at === "face" ? "idle_ready" : "idle_cool",
    padL: 966,
    padR: 60
  });
  const apply = (first, callback) => {
    const value9 = structuredClone(ref.current);
    callback(value9);
    apply2(first, value9);
  };
  const apply2 = (key, current) => {
    const now = performance.now();
    const value9 = ref2.current.at(-1);
    if (value9?.key === key && now - value9.t < 900) {
      value9.t = now;
    } else {
      ref2.current.push({
        c: ref.current,
        key,
        t: now
      });
    }
    if (ref2.current.length > 60) {
      ref2.current.shift();
    }
    ref.current = current;
    setValue8("");
    setValue(current);
  };
  const run = () => {
    const value9 = ref2.current.pop();
    if (!value9) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui("back");
    ref.current = value9.c;
    setValue(value9.c);
  };
  const run2 = () => {
    app.audio.ui("pick");
    setValue4(null);
    apply2(`roll ${sec} ${ref2.current.length}`, appearanceHelper16(ref.current, sec, app.profile.customs));
  };
  const apply3 = () => {
    app.audio.ui("start");
    setValue4(null);
    apply2(`roll all ${ref2.current.length}`, appearanceHelper15(ref.current.id, app.profile.customs));
  };
  const apply4 = () => {
    if (ref2.current.length) {
      setValue7(true);
    } else {
      nav.back();
    }
  };
  const apply5 = () => {
    const value9 = validateAthlete(ref.current);
    if (!value9.ok) {
      app.audio.ui("error");
      setValue8(value9.errors[0]);
      return;
    }
    const items = app.profile.customs;
    app.audio.ui("lock");
    rosterHelper1(value9.def.id);
    app.updateProfile({
      customs: items.some(record2 => record2.id === value9.def.id) ? items.map(record2 => record2.id === value9.def.id ? value9.def : record2) : [...items, value9.def]
    });
    nav.back();
  };
  const apply6 = value9 => {
    if (value9 !== sec) {
      app.audio.ui("toggle");
      setValue4(null);
      setValue2(value9);
    }
  };
  useLayoutEffect(() => {
    ref3.current?.focus(sec === "hair" ? `hair:${ref.current.look.hair.style}` : editorSettings1[sec]);
  }, [sec]);
  const apply7 = value9 => cycleSelection(editorTable1.map(item => item.v), sec, value9);
  const label = editorTable1.find(item => item.v === sec).label;
  const look = value2.look;
  const apply8 = (id, label2) => jsx(controlsHelper7, {
    id,
    label: label2,
    value: value2[id],
    onClick: () => onText(id)
  });
  const apply9 = () => {
    switch (sec) {
      case "body":
        return appearanceTable9.map(({
          k: id,
          label: label2
        }) => {
          const [min, max] = bodyBounds[id];
          return jsx(SliderRow, {
            id,
            label: label2,
            value: value2.body[id],
            min,
            max,
            step: id === "height" ? .01 : (max - min) / 20,
            show: value12 => id === "height" ? formatHeight(value12) : `${Math.round((value12 - min) / (max - min) * 100)}`,
            onChange: value12 => apply(`body.${id}`, value13 => {
              value13.body[id] = value12;
            })
          }, id);
        });
      case "skin":
      case "face":
      case "hair":
      case "top":
      case "bottom":
      case "shoes":
        return jsx(controlsHelper11, {
          sec,
          look,
          onText,
          put: (first, callback) => {
            setValue4(null);
            apply(first, value12 => callback(value12.look));
          }
        });
      case "extras":
        return jsx(Fragment, {
          children: [appearanceTable7.map(record2 => {
            const has = look.acc.find(event => record2.items.includes(event.type));
            return jsx(editorHelper3, {
              id: `x:${record2.id}`,
              label: record2.label,
              items: record2.items,
              has,
              onOpen: () => setValue5(record2.id),
              onChange: value12 => {
                if (value12 && !has && look.acc.length >= maxAccessories) {
                  app.audio.ui("error");
                  setValue8(`${maxAccessories} is plenty. Take something off first.`);
                  return;
                }
                app.audio.ui("toggle");
                apply(`acc ${record2.id}`, ({
                  look: value13
                }) => {
                  const value14 = value13.acc.find(event => record2.items.includes(event.type));
                  value13.acc = value13.acc.filter(item => item !== value14);
                  if (value12) {
                    value13.acc.push(appearanceHelper10(value12, value14, value13));
                  }
                  appearanceHelper9(value13);
                });
              }
            }, record2.id);
          }), jsx("div", {
            class: classNames("hung", !look.carry && "bare"),
            children: jsx(controlsHelper4, {
              id: "hip",
              label: "At the hip",
              value: look.carry,
              list: editorTable2,
              onChange: value12 => apply("hip", value13 => appearanceHelper3(value13.look, "carry", value12))
            })
          }), jsx("div", {
            class: classNames("hung", !look.pinned && "bare"),
            children: jsx(controlsHelper4, {
              id: "pinned",
              label: "On the chest",
              value: look.pinned,
              list: editorTable3,
              onChange: value12 => apply("pinned", value13 => appearanceHelper3(value13.look, "pinned", value12))
            })
          })]
        });
      case "skills":
        {
          const value9 = ratingBudget - appearanceHelper7(value2.stats);
          const value10 = appearanceTable8.findIndex(item => ratingKeys.every(item2 => item.stats[item2] === value2.stats[item2]));
          return jsx(Fragment, {
            children: [jsx("p", {
              class: classNames("purse", value9 === 0 && "dry"),
              children: [jsx("b", {
                children: jsx(AnimatedCount, {
                  v: value9,
                  ms: 120
                })
              }), jsx("span", {
                children: value9 === 0 ? "All spent. Take from one to give to another." : value9 === 1 ? "point left to hand out" : "points left to hand out"
              })]
            }), jsx(OptionRow, {
              id: "kind",
              label: "Start as",
              value: value10,
              options: [...(value10 < 0 ? [{
                v: -1,
                label: "Your own mix"
              }] : []), ...appearanceTable8.map((item, index) => ({
                v: index,
                label: item.label
              }))],
              onChange: value12 => {
                if (value12 >= 0) {
                  apply("kind", value13 => {
                    value13.stats = {
                      ...appearanceTable8[value12].stats
                    };
                    value13.pos = appearanceTable8[value12].pos;
                  });
                }
              }
            }), jsx(OptionRow, {
              id: "pos",
              label: "Position",
              value: value2.pos,
              options: appearanceHelper2(positions),
              onChange: pos => apply("pos", value12 => {
                value12.pos = pos;
              })
            }), ratingKeys.map(id => jsx(SliderRow, {
              id,
              label: ratingNames[id],
              value: value2.stats[id],
              min: ratingBounds[0],
              max: ratingBounds[1],
              cap: value2.stats[id] + value9,
              step: 1,
              onChange: value12 => apply(`stat ${id}`, value13 => {
                value13.stats[id] = value12;
              })
            }, id))]
          });
        }
      case "moves":
        {
          const value11 = dunks.find(record2 => record2.id === value2.sigDunk);
          const matches = value11.need > value2.stats.dunk;
          return jsx(Fragment, {
            children: [jsx(MenuButton, {
              id: "perk",
              class: "m-row m-line",
              onClick: () => setValue6(true),
              children: [jsx("span", {
                class: "m-opt-k",
                children: ["Knack", jsx("small", {
                  children: perks[value2.perk].text
                })]
              }), jsx("span", {
                class: "m-line-v big",
                children: perks[value2.perk].name
              })]
            }), jsx(OptionRow, {
              id: "trick",
              label: "Own trick",
              value: value2.sigTrick,
              options: signatureTricks.map(item => ({
                v: item,
                label: tricks.find(record2 => record2.id === item).name
              })),
              onChange: sigTrick => apply("trick", value12 => {
                value12.sigTrick = sigTrick;
              })
            }), jsx(OptionRow, {
              id: "dunk",
              label: "Own dunk",
              value: value2.sigDunk,
              options: dunks.map(record2 => ({
                v: record2.id,
                label: record2.name
              })),
              onChange: sigDunk => apply("dunk", value12 => {
                value12.sigDunk = sigDunk;
              }),
              note: value11.tier === 5 ? "Only with the lights out." : matches ? `Too much for you. Needs ${value11.need} in Dunk.` : undefined
            }), jsx(OptionRow, {
              id: "taunt",
              label: "After a big one",
              value: value2.taunt,
              options: emotes.map(record2 => ({
                v: record2.id,
                label: record2.name
              })),
              onChange: taunt => apply("taunt", value12 => {
                value12.taunt = taunt;
              })
            }), jsx(OptionRow, {
              id: "hand",
              label: "Hand",
              value: value2.hand,
              options: [{
                v: "R",
                label: "Right"
              }, {
                v: "L",
                label: "Left"
              }],
              onChange: hand => apply("hand", value12 => {
                value12.hand = hand;
              })
            }), jsx(SliderRow, {
              id: "release",
              label: "Shot",
              value: value2.release,
              min: proportionBounds[0],
              max: proportionBounds[1],
              step: .01,
              show: value12 => controlsHelper2(value12, proportionBounds, ["Snap", "Quick", "Even", "Slow", "Lazy"]),
              onChange: release => apply("release", value12 => {
                value12.release = release;
              })
            }), jsx(SliderRow, {
              id: "voice",
              label: "Voice",
              value: value2.voice,
              min: featureBounds[0],
              max: featureBounds[1],
              step: .05,
              show: value12 => controlsHelper2(value12, featureBounds, ["Cellar", "Low", "Even", "High", "Kettle"]),
              onChange: voice => apply("voice", value12 => {
                value12.voice = voice;
              })
            })]
          });
        }
      case "name":
        return jsx(Fragment, {
          children: [apply8("nick", "They shout"), apply8("name", "On the door"), apply8("from", "From"), apply8("quote", "Says"), apply8("bio", "The story"), jsx(controlsHelper4, {
            id: "crew",
            label: "Runs with",
            value: value2.crew,
            list: appearanceResult1,
            onChange: crew => apply("crew", value12 => {
              value12.crew = crew;
            })
          })]
        });
    }
  };
  const value8 = appearanceTable7.find(record2 => record2.id === value5);
  const of = value8 && look.acc.find(event => value8.items.includes(event.type));
  const onChange = (first, callback) => apply(`acc ${value5} ${first}`, value9 => callback(value9.look.acc.find(event => event.type === of.type)));
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: classNames("creator", (value5 || value6) && "under"),
      data: {
        sec
      },
      initial: "height",
      handle: current => {
        ref3.current = current;
      },
      style: cssVariables({
        "--c": athleteAccent(app.crews, value2)
      }),
      onBack: apply4,
      onFocus: values => {
        setValue3(values);
        setValue4(values.startsWith("hair:") ? values.slice(5) : null);
      },
      acts: [{
        a: "back",
        label: ref2.current.length ? "Drop it" : "Back",
        run: apply4
      }, {
        a: "tabL",
        b: "tabR",
        label: "Next part",
        run: () => apply6(apply7(-1))
      }, {
        a: "tabR",
        label: "",
        quiet: true,
        run: () => apply6(apply7(1))
      }, {
        a: "alt",
        label: `Roll ${label.toLowerCase()}`,
        run: run2
      }, {
        a: "info",
        label: "Surprise me",
        run: apply3
      }, {
        a: "alt2",
        label: "Undo",
        run
      }, {
        a: "start",
        label: "Keep",
        run: apply5
      }],
      children: [jsx(MenuSlab, {
        side: "l",
        w: 1040
      }), jsx("div", {
        class: "creator-nick",
        children: jsx(FittedMenuText, {
          class: "nick-word",
          text: value2.nick,
          max: 138,
          width: 800
        })
      }), jsx("nav", {
        class: "creator-rail",
        children: editorTable1.map(item => jsx("button", {
          type: "button",
          tabIndex: -1,
          class: classNames(item.v === sec && "on"),
          onClick: () => apply6(item.v),
          children: item.label
        }, item.v))
      }), jsx("div", {
        class: classNames("m-rows creator-rows", `rows-${sec}`),
        "data-scroll": true,
        "data-wrap": "y",
        "data-keep": "",
        "data-down": "save",
        children: apply9()
      }, sec), jsx("div", {
        class: "creator-go",
        children: [jsx(MenuButton, {
          id: "save",
          class: "m-cta",
          snd: "none",
          onClick: apply5,
          children: record.id ? "Keep it" : "Send them out"
        }), jsx("button", {
          type: "button",
          tabIndex: -1,
          class: "m-btn creator-luck",
          "aria-label": "Surprise me",
          onClick: apply3,
          children: [jsx(iconsHelper1, {
            n: "dice"
          }), jsx("span", {
            children: "Surprise me"
          })]
        }), children && jsx("p", {
          children
        }, children)]
      })]
    }), of && jsx(editorHelper4, {
      of,
      onClose: () => setValue5(null),
      onChange,
      onText: () => onText("tape")
    }), value6 && jsx(editorHelper5, {
      value: value2.perk,
      onClose: () => setValue6(false),
      onPick: perk => {
        setValue6(false);
        apply("perk", value9 => {
          value9.perk = perk;
        });
      }
    }), value4 && jsx(TextEntryDialog, {
      ...editorSettings3[value4],
      value: (value4 === "tape" ? of?.text : value4 === "number" || value4 === "text" ? look.top[value4] : value2[value4]) ?? "",
      onDone: value9 => {
        const value42 = value4;
        onText(null);
        if (value9 !== null) {
          if (value42 === "tape") {
            onChange("text", value10 => appearanceHelper3(value10, "text", value9 || undefined));
          } else {
            apply(value42, value10 => {
              if (value42 === "number" || value42 === "text") {
                value10.look.top[value42] = value9;
              } else {
                value10[value42] = value9;
              }
            });
          }
        }
      }
    }, value4), value7 && jsx(ConfirmDialog, {
      title: "Not finished?",
      text: record.id ? "Everything you changed since you came in is gone if you leave now." : `${value2.nick} never makes it out of this room if you leave now.`,
      yes: "Leave",
      no: "Stay",
      onNo: () => setValue7(false),
      onYes: () => nav.back()
    })]
  });
}
function editorHelper3(record) {
  const values = [null, ...record.items];
  const value = values.indexOf(record.has?.type ?? null);
  const apply = value2 => record.onChange(values[(value + value2 + values.length) % values.length]);
  return jsx(MenuButton, {
    id: record.id,
    class: "m-row m-opt",
    snd: record.has ? "confirm" : "none",
    onClick: () => record.has ? record.onOpen() : apply(1),
    onNav: value2 => value2 === "left" ? (apply(-1), true) : value2 === "right" ? (apply(1), true) : false,
    children: [jsx("span", {
      class: "m-opt-k",
      children: record.label
    }), jsx("span", {
      class: "extra-c",
      children: record.has && jsx(Fragment, {
        children: [jsx("i", {
          style: {
            background: record.has.color
          }
        }), jsx("i", {
          style: {
            background: record.has.color2 ?? record.has.color
          }
        })]
      })
    }), jsx("span", {
      class: classNames("m-opt-v", !record.has && "none"),
      children: [jsx("i", {
        class: "m-arrow l",
        onClick: value2 => {
          value2.stopPropagation();
          apply(-1);
        }
      }), jsx("b", {
        children: record.has ? appearanceHelper1(record.has.type) : "Nothing"
      }, value), jsx("i", {
        class: "m-arrow r",
        onClick: value2 => {
          value2.stopPropagation();
          apply(1);
        }
      })]
    })]
  });
}
function editorHelper4(value) {
  const {
    of
  } = value;
  const list = appearanceHelper11(of.type);
  return jsx(MenuFocusLayer, {
    class: "creator-sub",
    initial: "c1",
    onBack: value.onClose,
    acts: [{
      a: "back",
      label: "Done",
      run: value.onClose
    }, {
      a: "left",
      b: "right",
      label: "Change"
    }],
    children: jsx("div", {
      class: "m-rows creator-rows",
      children: [jsx("h2", {
        children: appearanceHelper1(of.type)
      }), !!list.length && jsx(controlsHelper4, {
        id: "kind",
        label: "Which",
        value: of.kind,
        list,
        onChange: value2 => value.onChange("kind", value3 => appearanceHelper3(value3, "kind", value2))
      }), secondaryAccessories.has(of.type) && jsx(controlsHelper7, {
        id: "tape",
        label: "Written on it",
        value: of.text,
        onClick: value.onText
      }), jsx(controlsHelper1, {
        id: "c1",
        label: "Mostly",
        value: of.color,
        colors: appearanceTable5,
        onChange: value2 => value.onChange("color", value3 => {
          value3.color = value2 ?? appearanceTable5[0];
        })
      }), jsx(controlsHelper1, {
        id: "c2",
        label: "A bit of",
        value: of.color2 ?? of.color,
        colors: appearanceTable5,
        onChange: value2 => value.onChange("color2", value3 => {
          value3.color2 = value2 ?? appearanceTable5[0];
        })
      }), jsx("div", {
        class: "m-rows-end",
        children: jsx(MenuButton, {
          id: "done",
          onClick: value.onClose,
          children: [jsx(iconsHelper1, {
            n: "check"
          }), "That will do"]
        })
      })]
    })
  });
}
function editorHelper5(entry) {
  const [value, setValue] = useState(entry.value);
  return jsx(MenuFocusLayer, {
    class: "creator-sub",
    initial: `perk:${entry.value}`,
    onBack: entry.onClose,
    onFocus: values => setValue(values.slice(5)),
    acts: [{
      a: "back",
      label: "Never mind",
      run: entry.onClose
    }, {
      a: "confirm",
      label: "Take it"
    }],
    children: jsx("div", {
      class: "m-rows creator-rows",
      "data-scroll": true,
      "data-look": true,
      children: [jsx("h2", {
        children: perks[value].name
      }), jsx("p", {
        class: "perk-text",
        children: perks[value].text
      }), jsx(controlsHelper6, {
        id: "perk",
        cols: 2,
        items: perkIds.map(item => ({
          v: item,
          label: perks[item].name
        })),
        value: entry.value,
        onPick: entry.onPick
      })]
    })
  });
}

export { editorHelper2 }
