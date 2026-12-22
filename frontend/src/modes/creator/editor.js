// Editor history, validation and save controls. See issues 103, 104.

import { MenuFocusLayer, useGameApp, useGameUiContext, useMenuStage } from '../../ui/navigation/focus.js'
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import { rollAthlete, rollSection } from './draft/roll.js'
import { customPlayerId } from '../locker/customs.js'
import { beltChoices, creatorSections, firstField, pinChoices, previewRegion, textPrompts } from './sections.js'
import { bodyBounds, featureBounds, maxAccessories, positions, proportionBounds, ratingBounds, ratingBudget, signatureTricks, validateAthlete } from '../../catalog/validation.js'
import { focusCustom } from '../locker/selection.js'
import { cycleSelection } from '../../ui/shared/tabs.js'
import { jsx } from 'preact/jsx-runtime'
import { TextRow, VariantRow, rangeCaption } from './controls.js'
import { bodyControls, crewChoices, ratingPresets, sumRatings } from './draft/presets.js'
import { OptionRow, SliderRow } from '../../ui/shared/options.js'
import { athleteAccent, formatHeight, ratingNames } from '../../ui/shared/ratings.js'
import { AppearanceControls } from './appearance.js'
import { Fragment } from 'preact'
import { accessorySlots, chooseAccessory, fitCollar } from './draft/accessories.js'
import { AccessoryEditor, AccessoryRow } from './accessories.js'
import { classNames, cssVariables } from '../../ui/shared/styles.js'
import { asOptions, setOptionalField } from './draft/options.js'
import { ratingKeys } from '../../catalog/rules.js'
import { AnimatedCount } from '../../ui/shared/counter.js'
import { dunks, emotes, tricks } from '../../catalog/moves.js'
import { MenuButton } from '../../ui/shared/controls.js'
import { perks } from '../../catalog/roster.js'
import { MenuSlab } from '../../ui/shared/slab.js'
import { FittedMenuText } from '../../ui/shared/fitted.js'
import { MenuIcon } from '../../ui/shared/icons.js'
import { PerkPicker } from './perks.js'
import { TextEntryDialog } from '../../ui/shared/entry.js'
import { ConfirmDialog } from '../../ui/shared/confirmation.js'

function CreatorScreen(props) {
  const {
    nav
  } = useGameUiContext();
  const app = useGameApp();
  const initial = useMemo(() => app.profile.customs.find(record => record.id === props.id) ?? rollAthlete(customPlayerId(), app.profile.customs), []);
  const [draft, setDraft] = useState(initial);
  const currentDraft = useRef(draft);
  currentDraft.current = draft;
  const [section, setSection] = useState("body");
  const [field, setField] = useState("height");
  const [previewStyle, setPreviewStyle] = useState(null);
  const [textField, setTextField] = useState(null);
  const [accessorySlot, setAccessorySlot] = useState(null);
  const [choosingPerk, setChoosingPerk] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [error, setError] = useState("");
  const undoStack = useRef([]);
  const menu = useRef(null);
  const preview = useMemo(() => previewStyle && previewStyle !== draft.look.hair.style ? {
    ...draft,
    look: {
      ...draft.look,
      hair: {
        ...draft.look.hair,
        style: previewStyle
      }
    }
  } : draft, [draft, previewStyle]);
  const region = previewRegion(section, field);
  useMenuStage("select", {
    focus: preview,
    at: region,
    clip: region === "face" ? "idle_ready" : "idle_cool",
    padL: 966,
    padR: 60
  });
  const edit = (first, callback) => {
    const value2 = structuredClone(currentDraft.current);
    callback(value2);
    commit(first, value2);
  };
  const commit = (key, current) => {
    const now = performance.now();
    const value2 = undoStack.current.at(-1);
    if (value2?.key === key && now - value2.t < 900) {
      value2.t = now;
    } else {
      undoStack.current.push({
        c: currentDraft.current,
        key,
        t: now
      });
    }
    if (undoStack.current.length > 60) {
      undoStack.current.shift();
    }
    currentDraft.current = current;
    setError("");
    setDraft(current);
  };
  const undo = () => {
    const value2 = undoStack.current.pop();
    if (!value2) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui("back");
    currentDraft.current = value2.c;
    setDraft(value2.c);
  };
  const rollCurrentSection = () => {
    app.audio.ui("pick");
    setPreviewStyle(null);
    commit(`roll ${section} ${undoStack.current.length}`, rollSection(currentDraft.current, section, app.profile.customs));
  };
  const surprise = () => {
    app.audio.ui("start");
    setPreviewStyle(null);
    commit(`roll all ${undoStack.current.length}`, rollAthlete(currentDraft.current.id, app.profile.customs));
  };
  const leave = () => {
    if (undoStack.current.length) {
      setDiscarding(true);
    } else {
      nav.back();
    }
  };
  const save = () => {
    const value2 = validateAthlete(currentDraft.current);
    if (!value2.ok) {
      app.audio.ui("error");
      setError(value2.errors[0]);
      return;
    }
    const items = app.profile.customs;
    app.audio.ui("lock");
    focusCustom(value2.def.id);
    app.updateProfile({
      customs: items.some(record => record.id === value2.def.id) ? items.map(record => record.id === value2.def.id ? value2.def : record) : [...items, value2.def]
    });
    nav.back();
  };
  const selectSection = value2 => {
    if (value2 !== section) {
      app.audio.ui("toggle");
      setPreviewStyle(null);
      setSection(value2);
    }
  };
  useLayoutEffect(() => {
    menu.current?.focus(section === "hair" ? `hair:${currentDraft.current.look.hair.style}` : firstField[section]);
  }, [section]);
  const nextSection = value2 => cycleSelection(creatorSections.map(item => item.v), section, value2);
  const sectionLabel = creatorSections.find(item => item.v === section).label;
  const look = draft.look;
  const textRow = (id, label) => jsx(TextRow, {
    id,
    label,
    value: draft[id],
    onClick: () => setTextField(id)
  });
  const renderFields = () => {
    switch (section) {
      case "body":
        return bodyControls.map(({
          k: id,
          label
        }) => {
          const [min, max] = bodyBounds[id];
          return jsx(SliderRow, {
            id,
            label,
            value: draft.body[id],
            min,
            max,
            step: id === "height" ? .01 : (max - min) / 20,
            show: value5 => id === "height" ? formatHeight(value5) : `${Math.round((value5 - min) / (max - min) * 100)}`,
            onChange: value5 => edit(`body.${id}`, value6 => {
              value6.body[id] = value5;
            })
          }, id);
        });
      case "skin":
      case "face":
      case "hair":
      case "top":
      case "bottom":
      case "shoes":
        return jsx(AppearanceControls, {
          sec: section,
          look,
          onText: setTextField,
          put: (first, callback) => {
            setPreviewStyle(null);
            edit(first, value5 => callback(value5.look));
          }
        });
      case "extras":
        return jsx(Fragment, {
          children: [accessorySlots.map(record => {
            const has = look.acc.find(event => record.items.includes(event.type));
            return jsx(AccessoryRow, {
              id: `x:${record.id}`,
              label: record.label,
              items: record.items,
              has,
              onOpen: () => setAccessorySlot(record.id),
              onChange: value5 => {
                if (value5 && !has && look.acc.length >= maxAccessories) {
                  app.audio.ui("error");
                  setError(`${maxAccessories} is plenty. Take something off first.`);
                  return;
                }
                app.audio.ui("toggle");
                edit(`acc ${record.id}`, ({
                  look: value6
                }) => {
                  const value7 = value6.acc.find(event => record.items.includes(event.type));
                  value6.acc = value6.acc.filter(item => item !== value7);
                  if (value5) {
                    value6.acc.push(chooseAccessory(value5, value7, value6));
                  }
                  fitCollar(value6);
                });
              }
            }, record.id);
          }), jsx("div", {
            class: classNames("hung", !look.carry && "bare"),
            children: jsx(VariantRow, {
              id: "hip",
              label: "At the hip",
              value: look.carry,
              list: beltChoices,
              onChange: value5 => edit("hip", value6 => setOptionalField(value6.look, "carry", value5))
            })
          }), jsx("div", {
            class: classNames("hung", !look.pinned && "bare"),
            children: jsx(VariantRow, {
              id: "pinned",
              label: "On the chest",
              value: look.pinned,
              list: pinChoices,
              onChange: value5 => edit("pinned", value6 => setOptionalField(value6.look, "pinned", value5))
            })
          })]
        });
      case "skills":
        {
          const value2 = ratingBudget - sumRatings(draft.stats);
          const value3 = ratingPresets.findIndex(item => ratingKeys.every(item2 => item.stats[item2] === draft.stats[item2]));
          return jsx(Fragment, {
            children: [jsx("p", {
              class: classNames("purse", value2 === 0 && "dry"),
              children: [jsx("b", {
                children: jsx(AnimatedCount, {
                  v: value2,
                  ms: 120
                })
              }), jsx("span", {
                children: value2 === 0 ? "All spent. Take from one to give to another." : value2 === 1 ? "point left to hand out" : "points left to hand out"
              })]
            }), jsx(OptionRow, {
              id: "kind",
              label: "Start as",
              value: value3,
              options: [...(value3 < 0 ? [{
                v: -1,
                label: "Your own mix"
              }] : []), ...ratingPresets.map((item, index) => ({
                v: index,
                label: item.label
              }))],
              onChange: value5 => {
                if (value5 >= 0) {
                  edit("kind", value6 => {
                    value6.stats = {
                      ...ratingPresets[value5].stats
                    };
                    value6.pos = ratingPresets[value5].pos;
                  });
                }
              }
            }), jsx(OptionRow, {
              id: "pos",
              label: "Position",
              value: draft.pos,
              options: asOptions(positions),
              onChange: pos => edit("pos", value5 => {
                value5.pos = pos;
              })
            }), ratingKeys.map(id => jsx(SliderRow, {
              id,
              label: ratingNames[id],
              value: draft.stats[id],
              min: ratingBounds[0],
              max: ratingBounds[1],
              cap: draft.stats[id] + value2,
              step: 1,
              onChange: value5 => edit(`stat ${id}`, value6 => {
                value6.stats[id] = value5;
              })
            }, id))]
          });
        }
      case "moves":
        {
          const value4 = dunks.find(record => record.id === draft.sigDunk);
          const matches = value4.need > draft.stats.dunk;
          return jsx(Fragment, {
            children: [jsx(MenuButton, {
              id: "perk",
              class: "m-row m-line",
              onClick: () => setChoosingPerk(true),
              children: [jsx("span", {
                class: "m-opt-k",
                children: ["Knack", jsx("small", {
                  children: perks[draft.perk].text
                })]
              }), jsx("span", {
                class: "m-line-v big",
                children: perks[draft.perk].name
              })]
            }), jsx(OptionRow, {
              id: "trick",
              label: "Own trick",
              value: draft.sigTrick,
              options: signatureTricks.map(item => ({
                v: item,
                label: tricks.find(record => record.id === item).name
              })),
              onChange: sigTrick => edit("trick", value5 => {
                value5.sigTrick = sigTrick;
              })
            }), jsx(OptionRow, {
              id: "dunk",
              label: "Own dunk",
              value: draft.sigDunk,
              options: dunks.map(record => ({
                v: record.id,
                label: record.name
              })),
              onChange: sigDunk => edit("dunk", value5 => {
                value5.sigDunk = sigDunk;
              }),
              note: value4.tier === 5 ? "Only with the lights out." : matches ? `Too much for you. Needs ${value4.need} in Dunk.` : undefined
            }), jsx(OptionRow, {
              id: "taunt",
              label: "After a big one",
              value: draft.taunt,
              options: emotes.map(record => ({
                v: record.id,
                label: record.name
              })),
              onChange: taunt => edit("taunt", value5 => {
                value5.taunt = taunt;
              })
            }), jsx(OptionRow, {
              id: "hand",
              label: "Hand",
              value: draft.hand,
              options: [{
                v: "R",
                label: "Right"
              }, {
                v: "L",
                label: "Left"
              }],
              onChange: hand => edit("hand", value5 => {
                value5.hand = hand;
              })
            }), jsx(SliderRow, {
              id: "release",
              label: "Shot",
              value: draft.release,
              min: proportionBounds[0],
              max: proportionBounds[1],
              step: .01,
              show: value5 => rangeCaption(value5, proportionBounds, ["Snap", "Quick", "Even", "Slow", "Lazy"]),
              onChange: release => edit("release", value5 => {
                value5.release = release;
              })
            }), jsx(SliderRow, {
              id: "voice",
              label: "Voice",
              value: draft.voice,
              min: featureBounds[0],
              max: featureBounds[1],
              step: .05,
              show: value5 => rangeCaption(value5, featureBounds, ["Cellar", "Low", "Even", "High", "Kettle"]),
              onChange: voice => edit("voice", value5 => {
                value5.voice = voice;
              })
            })]
          });
        }
      case "name":
        return jsx(Fragment, {
          children: [textRow("nick", "They shout"), textRow("name", "On the door"), textRow("from", "From"), textRow("quote", "Says"), textRow("bio", "The story"), jsx(VariantRow, {
            id: "crew",
            label: "Runs with",
            value: draft.crew,
            list: crewChoices,
            onChange: crew => edit("crew", value5 => {
              value5.crew = crew;
            })
          })]
        });
    }
  };
  const value = accessorySlots.find(record => record.id === accessorySlot);
  const of = value && look.acc.find(event => value.items.includes(event.type));
  const onChange = (first, callback) => edit(`acc ${accessorySlot} ${first}`, value2 => callback(value2.look.acc.find(event => event.type === of.type)));
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: classNames("creator", (accessorySlot || choosingPerk) && "under"),
      data: {
        sec: section
      },
      initial: "height",
      handle: current => {
        menu.current = current;
      },
      style: cssVariables({
        "--c": athleteAccent(app.crews, draft)
      }),
      onBack: leave,
      onFocus: values => {
        setField(values);
        setPreviewStyle(values.startsWith("hair:") ? values.slice(5) : null);
      },
      acts: [{
        a: "back",
        label: undoStack.current.length ? "Drop it" : "Back",
        run: leave
      }, {
        a: "tabL",
        b: "tabR",
        label: "Next part",
        run: () => selectSection(nextSection(-1))
      }, {
        a: "tabR",
        label: "",
        quiet: true,
        run: () => selectSection(nextSection(1))
      }, {
        a: "alt",
        label: `Roll ${sectionLabel.toLowerCase()}`,
        run: rollCurrentSection
      }, {
        a: "info",
        label: "Surprise me",
        run: surprise
      }, {
        a: "alt2",
        label: "Undo",
        run: undo
      }, {
        a: "start",
        label: "Keep",
        run: save
      }],
      children: [jsx(MenuSlab, {
        side: "l",
        w: 1040
      }), jsx("div", {
        class: "creator-nick",
        children: jsx(FittedMenuText, {
          class: "nick-word",
          text: draft.nick,
          max: 138,
          width: 800
        })
      }), jsx("nav", {
        class: "creator-rail",
        children: creatorSections.map(item => jsx("button", {
          type: "button",
          tabIndex: -1,
          class: classNames(item.v === section && "on"),
          onClick: () => selectSection(item.v),
          children: item.label
        }, item.v))
      }), jsx("div", {
        class: classNames("m-rows creator-rows", `rows-${section}`),
        "data-scroll": true,
        "data-wrap": "y",
        "data-keep": "",
        "data-down": "save",
        children: renderFields()
      }, section), jsx("div", {
        class: "creator-go",
        children: [jsx(MenuButton, {
          id: "save",
          class: "m-cta",
          snd: "none",
          onClick: save,
          children: props.id ? "Keep it" : "Send them out"
        }), jsx("button", {
          type: "button",
          tabIndex: -1,
          class: "m-btn creator-luck",
          "aria-label": "Surprise me",
          onClick: surprise,
          children: [jsx(MenuIcon, {
            n: "dice"
          }), jsx("span", {
            children: "Surprise me"
          })]
        }), error && jsx("p", {
          children: error
        }, error)]
      })]
    }), of && jsx(AccessoryEditor, {
      of,
      onClose: () => setAccessorySlot(null),
      onChange,
      onText: () => setTextField("tape")
    }), choosingPerk && jsx(PerkPicker, {
      value: draft.perk,
      onClose: () => setChoosingPerk(false),
      onPick: perk => {
        setChoosingPerk(false);
        edit("perk", value2 => {
          value2.perk = perk;
        });
      }
    }), textField && jsx(TextEntryDialog, {
      ...textPrompts[textField],
      value: (textField === "tape" ? of?.text : textField === "number" || textField === "text" ? look.top[textField] : draft[textField]) ?? "",
      onDone: value2 => {
        const textField2 = textField;
        setTextField(null);
        if (value2 !== null) {
          if (textField2 === "tape") {
            onChange("text", value3 => setOptionalField(value3, "text", value2 || undefined));
          } else {
            edit(textField2, value3 => {
              if (textField2 === "number" || textField2 === "text") {
                value3.look.top[textField2] = value2;
              } else {
                value3[textField2] = value2;
              }
            });
          }
        }
      }
    }, textField), discarding && jsx(ConfirmDialog, {
      title: "Not finished?",
      text: props.id ? "Everything you changed since you came in is gone if you leave now." : `${draft.nick} never makes it out of this room if you leave now.`,
      yes: "Leave",
      no: "Stay",
      onNo: () => setDiscarding(false),
      onYes: () => nav.back()
    })]
  });
}

export { CreatorScreen }
