// Creator controls and appearance details. See issues 103.

import { useGameUiContext } from '../navigation/focus.js'
import { jsx } from 'preact/jsx-runtime'
import { MenuButton } from '../shared/controls.js'
import { classNames, cssVariables } from '../shared/styles.js'
import { OptionRow, SliderRow, toggleOptions } from '../shared/options.js'
import { appearanceHelper2, appearanceHelper3, appearanceHelper8, appearanceObject1, appearanceObject2, appearanceObject3, appearanceObject4, appearanceObject5, appearanceObject6, appearanceSettings2, appearanceSettings3, appearanceTable1, appearanceTable11, appearanceTable12, appearanceTable13, appearanceTable14, appearanceTable15, appearanceTable16, appearanceTable17, appearanceTable2, appearanceTable3, appearanceTable4, appearanceTable5, appearanceTable6, appearanceText1 } from '../../locker/appearance.js'
import { Fragment } from 'preact'
import { accessoryShapes, bottomStyles, browShapes, eyeShapes, facePaintStyles, facialHairStyles, hairStyles, hairlines, headShapes, hemShapes, jawShapes, noseShapes, scarLocations, shavePatterns, shoeModelCounts, shoeStyles, sleeveSeams, teethStyles, topStyles, uniformPatterns } from '../../catalog/validation.js'

function controlsHelper1(entry) {
  const {
    app
  } = useGameUiContext();
  const value = entry.value && !entry.colors.includes(entry.value) ? [entry.value] : [];
  const values = [...(entry.none ? [undefined] : []), ...value, ...entry.colors];
  const maxValue = Math.max(0, values.indexOf(entry.value));
  const apply = value2 => {
    const value3 = (value2 + values.length) % values.length;
    if (value3 !== maxValue) {
      app.audio.ui("move");
      entry.onChange(values[value3]);
    }
  };
  return jsx(MenuButton, {
    id: entry.id,
    class: "m-row m-swatches",
    snd: "none",
    onClick: () => {},
    onNav: value2 => value2 === "left" ? (apply(maxValue - 1), true) : value2 === "right" ? (apply(maxValue + 1), true) : false,
    children: [jsx("span", {
      class: "m-opt-k",
      children: entry.label
    }), jsx("span", {
      class: "m-glass",
      style: cssVariables({
        "--n": values.length
      }),
      children: values.map((item, index) => jsx("i", {
        class: classNames(!item && "none", index === maxValue && "on"),
        style: item ? cssVariables({
          "--g": item
        }) : undefined,
        onClick: value2 => {
          value2.stopPropagation();
          apply(index);
        }
      }, item ?? "none"))
    })]
  });
}
const controlsHelper2 = (x, [value, value2], values) => values[Math.min(values.length - 1, Math.floor((x - value) / (value2 - value) * values.length + 1e-6))].toUpperCase();
const controlsHelper3 = value => jsx("h3", {
  class: "row-group",
  children: value.children
});
function controlsHelper4(entry) {
  const value = JSON.stringify(entry.value);
  const value2 = entry.list.findIndex(item => JSON.stringify(item.v) === value);
  const items = entry.list.map((item, index) => ({
    v: index,
    label: item.label
  }));
  return jsx(OptionRow, {
    id: entry.id,
    label: entry.label,
    value: value2,
    options: value2 < 0 ? [{
      v: -1,
      label: "As it comes"
    }, ...items] : items,
    onChange: value3 => {
      if (value3 >= 0) {
        entry.onChange(structuredClone(entry.list[value3].v));
      }
    }
  });
}
function controlsHelper5(record) {
  const {
    range: [min, max],
    words,
    least
  } = record;
  return jsx(SliderRow, {
    id: record.id,
    label: record.label,
    class: "spoken",
    value: record.value,
    min,
    max,
    step: (max - min) / 20,
    show: value => least && value <= min ? least.toUpperCase() : controlsHelper2(value, record.range, words),
    onChange: record.onChange
  });
}
function controlsHelper6(record) {
  return jsx("div", {
    class: "pegs",
    style: cssVariables({
      "--cols": record.cols
    }),
    "data-keep": `${record.id}:${record.value}`,
    children: record.items.map(item => jsx(MenuButton, {
      id: `${record.id}:${item.v}`,
      class: classNames("peg", item.v === record.value && "on"),
      snd: "pick",
      onClick: () => record.onPick(item.v),
      children: item.label
    }, item.v))
  });
}
function controlsHelper7(record) {
  return jsx(MenuButton, {
    id: record.id,
    class: "m-row m-line",
    onClick: record.onClick,
    children: [jsx("span", {
      class: "m-opt-k",
      children: record.label
    }), jsx("span", {
      class: classNames("m-line-v", !record.value && "none"),
      children: record.value || "Nothing"
    })]
  });
}
const controlsHelper8 = (label, label2) => [{
  v: false,
  label
}, {
  v: true,
  label: label2
}];
const controlsHelper9 = (...items) => items.map((label, index) => ({
  v: index,
  label
}));
const controlsHelper10 = (label, y, z) => [{
  v: undefined,
  label
}, ...appearanceHelper2(y, z)];
function controlsHelper11({
  sec: value,
  look: value2,
  put: callback,
  onText: callback2
}) {
  const {
    face,
    hair,
    top,
    bottom,
    shoes
  } = value2;
  const value3 = top.cut ?? {};
  const value4 = bottom.wear ?? {};
  const apply = (id, label, value12, list, callback3) => jsx(controlsHelper4, {
    id,
    label,
    value: value12,
    list,
    onChange: value13 => callback(id, value14 => callback3(value14, value13))
  });
  const apply2 = (id, label, value12, range, words, callback3, least) => jsx(controlsHelper5, {
    id,
    label,
    value: value12,
    range,
    words,
    least,
    onChange: value13 => callback(id, value14 => callback3(value14, value13))
  });
  const apply3 = (id, label, value12, colors, callback3) => jsx(controlsHelper1, {
    id,
    label,
    value: value12,
    colors,
    onChange: value13 => callback(id, value14 => callback3(value14, value13 ?? colors[0]))
  });
  const apply4 = (id, label, value12, colors, callback3) => jsx(controlsHelper1, {
    id,
    label,
    none: true,
    value: value12,
    colors,
    onChange: value13 => callback(id, value14 => callback3(value14, value13))
  });
  const apply5 = (x, y, z) => apply3(y, z, value2[x][y] ?? appearanceTable5[0], appearanceTable5, (first, second) => {
    first[x][y] = second;
  });
  const apply6 = value12 => (first, second) => appearanceHelper3(first.top.cut ??= {}, value12, second);
  const apply7 = value12 => (first, second) => appearanceHelper3(first.bottom.wear ??= {}, value12, second);
  switch (value) {
    case "skin":
      {
        const value5 = value2.marks?.find(value12 => value12.kind === "plaster");
        return jsx(Fragment, {
          children: [apply3("skin", "Skin", value2.skin, appearanceTable1, (first, skin) => {
            first.skin = skin;
          }), apply2("lines", "Years", Math.max(0, ((face.lines ?? 0) - .2) / .8), [0, 1], ["Some", "Enough", "Plenty", "All of them"], (first, second) => appearanceHelper3(first.face, "lines", second ? Number((.2 + .8 * second).toFixed(3)) : undefined), "Few"), apply("freckles", "Freckles", !!face.freckles, toggleOptions, (first, second) => appearanceHelper3(first.face, "freckles", second)), apply("moles", "Moles", face.moles, appearanceTable11, (first, moles) => {
            first.face.moles = moles;
          }), apply2("tan", "Tan line", value2.tan ?? 0, [0, .9], ["Shoulder", "Half way", "Elbow"], (first, second) => appearanceHelper3(first, "tan", second || undefined), "None"), jsx(controlsHelper3, {
            children: "Scars and bandages"
          }), apply("scar", "On the face", face.scar, controlsHelper10("None", scarLocations), (first, second) => appearanceHelper3(first.face, "scar", second)), apply("marks", "Arms and legs", value2.marks?.map(({
            color: value12,
            ...value13
          }) => value13), appearanceTable12, (first, items2) => appearanceHelper3(first, "marks", items2?.map(value12 => value12.kind === "plaster" ? {
            ...value12,
            color: value5?.color ?? appearanceText1
          } : value12))), value5 && apply3("plaster", "Bandage", value5.color ?? appearanceText1, [appearanceText1, ...appearanceTable5], (first, color) => {
            for (const item of first.marks ?? []) {
              if (item.kind === "plaster") {
                item.color = color;
              }
            }
          }), jsx(controlsHelper3, {
            children: "Painted"
          }), apply("paint", "Face", face.paint?.style, controlsHelper10("Nothing", facePaintStyles), (first, style) => appearanceHelper3(first.face, "paint", style && {
            style,
            color: face.paint?.color ?? top.accent
          })), face.paint && apply3("paintc", "Paint", face.paint.color, appearanceTable5, (first, color) => {
            first.face.paint.color = color;
          }), apply4("nails", "Nails", value2.nails, appearanceTable5, (first, second) => appearanceHelper3(first, "nails", second))]
        });
      }
    case "face":
      return jsx(Fragment, {
        children: [apply("head", "Shape", face.head, controlsHelper10("By the jaw", headShapes), (first, second) => appearanceHelper3(first.face, "head", second)), apply("jaw", "Jaw", face.jaw, appearanceHelper2(jawShapes), (first, jaw) => {
          first.face.jaw = jaw;
        }), apply2("cheeks", "Cheeks", face.cheeks ?? 0, [-1, 1], ["Hollow", "Lean", "Even", "Full", "Round"], (first, cheeks) => {
          first.face.cheeks = cheeks;
        }), apply2("ears", "Ears", face.ears ?? 0, [-1, 1], ["Tiny", "Small", "Even", "Big", "Huge"], (first, ears) => {
          first.face.ears = ears;
        }), jsx(controlsHelper3, {
          children: "Eyes"
        }), apply("eyes", "Eyes", face.eyes, appearanceHelper2(eyeShapes), (first, eyes) => {
          first.face.eyes = eyes;
        }), apply3("iris", "Color", face.eyeColor, appearanceTable3, (first, eyeColor) => {
          first.face.eyeColor = eyeColor;
        }), apply2("gap", "Apart", face.eyeGap ?? 0, [-1, 1], ["Close", "Near", "Even", "Wide", "Far"], (first, eyeGap) => {
          first.face.eyeGap = eyeGap;
        }), apply("brows", "Brows", face.brows, appearanceHelper2(browShapes), (first, brows) => {
          first.face.brows = brows;
        }), jsx(controlsHelper3, {
          children: "Nose and mouth"
        }), apply("nose", "Nose", face.nose, appearanceHelper2(noseShapes), (first, nose) => {
          first.face.nose = nose;
        }), apply2("lips", "Lips", face.lips, [0, 1], ["Thin", "Narrow", "Even", "Full", "Big"], (first, lips) => {
          first.face.lips = lips;
        }), apply4("lipstick", "Lipstick", face.lipColor, appearanceTable4, (first, second) => appearanceHelper3(first.face, "lipColor", second)), apply("teeth", "Teeth", face.teeth ?? "even", appearanceHelper2(teethStyles, {
          gap: "A gap",
          chip: "Chipped"
        }), (first, teeth) => {
          first.face.teeth = teeth;
        })]
      });
    case "hair":
      {
        const {
          style: value6,
          beads
        } = hair;
        const matches = value6 === "bald";
        const items = accessoryShapes.filter(item => item === "pencil" || (item === "aerial" ? value6 === "topknot" : !matches && value6 !== "buzz"));
        return jsx(Fragment, {
          children: [jsx(controlsHelper6, {
            id: "hair",
            cols: 3,
            items: appearanceHelper2(hairStyles),
            value: value6,
            onPick: style => callback("hair", value12 => {
              value12.hair.style = style;
            })
          }), apply3("hairc", "Color", hair.color, appearanceTable2, (first, color) => {
            first.hair.color = color;
          }), apply4("tips", "Tips", hair.tips, appearanceTable2, (first, second) => appearanceHelper3(first.hair, "tips", second)), apply("beard", "Beard", value2.facialHair, appearanceHelper2(facialHairStyles), (first, facialHair) => {
            first.facialHair = facialHair;
          }), jsx(controlsHelper3, {
            children: "Done up"
          }), !matches && apply("line", "Hairline", hair.line, controlsHelper10("As it grows", hairlines, {
            high: "High"
          }), (first, second) => appearanceHelper3(first.hair, "line", second)), appearanceObject3.has(value6) && apply("shave", "Shaved in", hair.shave, controlsHelper10("Nothing", shavePatterns, {
            stripe: "A line",
            twin: "Two lines"
          }), (first, second) => appearanceHelper3(first.hair, "shave", second)), value6 === "long" && apply2("wave", "Waves", hair.wave ?? .4, [0, 1], ["Straight", "Soft", "Wavy", "Stormy"], (first, wave) => {
            first.hair.wave = wave;
          }), value6 === "fade" && apply("wave", "On top", hair.wave !== 0, controlsHelper8("Smooth", "Waves"), (first, second) => {
            first.hair.wave = second ? 1 : 0;
          }), appearanceObject6.has(value6) && apply("laid", "Baby hair", !!hair.laid, controlsHelper8("Left alone", "Laid down"), (first, second) => appearanceHelper3(first.hair, "laid", second)), appearanceObject5.has(value6) && apply3("tie", "Band", hair.tie ?? appearanceTable5[0], appearanceTable5, (first, tie) => {
            first.hair.tie = tie;
          }), appearanceObject4.has(value6) && apply("beads", "Beads", beads && {
            ...(beads.metal && {
              metal: true
            }),
            every: beads.every
          }, appearanceTable13, (first, second) => appearanceHelper3(first.hair, "beads", second && {
            ...second,
            color: beads && !beads.metal == !second.metal ? beads.color : second.metal ? appearanceTable6[0] : top.accent
          })), appearanceObject4.has(value6) && beads && apply3("beadc", beads.metal ? "Cuffs in" : "Beads in", beads.color, beads.metal ? appearanceTable6 : appearanceTable5, (first, color) => {
            first.hair.beads.color = color;
          }), apply("pin", "Stuck in it", hair.pin, controlsHelper10("Nothing", items, {
            aerial: "An antenna",
            pencil: "A pencil"
          }), (first, second) => appearanceHelper3(first.hair, "pin", second))]
        });
      }
    case "top":
      {
        const apply8 = value12 => appearanceSettings2[top.type].includes(value12);
        const value7 = appearanceObject2.has(top.type);
        const [value8, value9] = value3.arm ?? [1, 1];
        const [value10, value11] = value3.hole ?? [0, 0];
        return jsx(Fragment, {
          children: [apply("type", "Cut", top.type, appearanceHelper2(topStyles), (first, type) => {
            first.top.type = type;
            if (appearanceObject1.has(type)) {
              first.top.under ??= appearanceTable5[0];
            }
          }), apply("pattern", "Pattern", top.pattern, appearanceHelper2(uniformPatterns), (first, pattern) => {
            first.top.pattern = pattern;
          }), apply5("top", "base", "Cloth"), apply5("top", "accent", "Pattern in"), apply5("top", "trim", "Edges"), appearanceObject1.has(top.type) && apply5("top", "under", "Underneath"), jsx(controlsHelper3, {
            children: "Print"
          }), jsx(controlsHelper7, {
            id: "number",
            label: "Number",
            value: top.number,
            onClick: () => callback2("number")
          }), jsx(controlsHelper7, {
            id: "text",
            label: "Across the chest",
            value: top.text,
            onClick: () => callback2("text")
          }), apply8("worn") && apply("worn", "Washed", !!value3.worn, controlsHelper8("Once", "Too often"), apply6("worn")), jsx(controlsHelper3, {
            children: "How it sits"
          }), apply8("wide") && apply2("wide", "Room", value3.wide ?? 1, [.4, 1.6], ["Tight", "Slim", "Easy", "Loose", "Huge"], apply6("wide")), apply8("long") && apply2("long", "Length", value3.long ?? 0, [-.05, .04], ["Short", "Trim", "Even", "Long", "Longest"], apply6("long")), apply8("vee") && apply("vee", "Neck", !!value3.vee, controlsHelper8("Round", "To a point"), apply6("vee")), apply8("hem") && apply("hem", "Hem", value3.hem ?? "level", appearanceHelper2(hemShapes, {
            level: "Straight"
          }), apply6("hem")), apply8("tail") && apply2("tail", "At the back", value3.tail ?? 0, [0, .05], ["Longer", "Long", "A tail"], (first, second) => apply6("tail")(first, second || undefined), "Even"), apply8("tuck") && !appearanceHelper8(value2, "waist_shirt", "tool_belt", "apron") && apply("tuck", "Tucked in", value3.tuck, appearanceTable14, apply6("tuck")), apply8("arm") && apply2("arm", "Sleeves", value8, value7 ? [.6, 1] : [.6, 1.5], value7 ? ["Pushed up", "Half way", "Down"] : ["Cap", "Short", "Even", "Long"], (first, second) => apply6("arm")(first, [second, value9])), apply8("arm") && apply2("full", "Sleeve width", value9, [.5, 1.9], ["Tight", "Slim", "Even", "Wide", "Wings"], (first, second) => apply6("arm")(first, [value8, second])), apply8("rolled") && apply("rolled", "Turned up", !!value3.rolled, controlsHelper8("No", "Once"), apply6("rolled")), apply8("seam") && apply("seam", "Shoulders", value3.seam ?? "set", appearanceHelper2(sleeveSeams, {
            set: "Sewn in",
            drop: "Dropped"
          }), apply6("seam")), apply8("hole") && apply2("strap", "Straps", value10, [-.1, .06], ["Strings", "Thin", "Even", "Wide"], (first, second) => apply6("hole")(first, [second, value11])), apply8("hole") && apply2("deep", "Armholes", value11, [0, .065], ["Low", "Deep", "Ribs"], (first, second) => apply6("hole")(first, [value10, second]), "Even")]
        });
      }
    case "bottom":
      {
        const matches2 = bottom.type === "track_pants";
        return jsx(Fragment, {
          children: [apply("type", "Cut", bottom.type, appearanceHelper2(bottomStyles), (first, type) => {
            first.bottom.type = type;
            if (type === "tights_shorts") {
              first.bottom.under ??= appearanceTable5[4];
            }
          }), apply("pattern", "Pattern", bottom.pattern, appearanceHelper2(uniformPatterns), (first, pattern) => {
            first.bottom.pattern = pattern;
          }), apply5("bottom", "base", "Cloth"), apply5("bottom", "accent", "Pattern in"), apply5("bottom", "trim", "Edges"), bottom.type === "tights_shorts" && apply5("bottom", "under", "Tights"), jsx(controlsHelper3, {
            children: "How they sit"
          }), apply("satin", "Finish", !!value4.satin, controlsHelper8("Matte", "Shiny"), apply7("satin")), !appearanceHelper8(value2, "apron") && apply("lace", "Cord", value4.lace, appearanceTable15, apply7("lace")), !matches2 && bottom.type !== "joggers" && apply("tug", "One leg up", value4.tug, appearanceTable16, apply7("tug")), matches2 && apply("snaps", "Ankles", {
            ...(value4.snaps && {
              snaps: true
            }),
            ...(value4.open && {
              open: value4.open
            })
          }, appearanceTable17, (first, second) => {
            apply7("snaps")(first, second.snaps);
            apply7("open")(first, second.open);
          }), bottom.type === "cargo_shorts" && apply("flap", "Pockets", value4.flap, [{
            v: undefined,
            label: "Both shut"
          }, {
            v: 0,
            label: "Left open"
          }, {
            v: 1,
            label: "Right open"
          }], apply7("flap"))]
        });
      }
    case "shoes":
      {
        const apply9 = (first, second) => apply3(first, second, shoes[first], appearanceTable5, (first2, second2) => {
          first2.shoes[first] = second2;
        });
        const apply10 = (first, second) => apply4(first, second, shoes[first], appearanceTable5, (first2, second2) => appearanceHelper3(first2.shoes, first, second2));
        return jsx(Fragment, {
          children: [apply("type", "Cut", shoes.type, appearanceHelper2(shoeStyles), (first, type) => {
            first.shoes.type = type;
            first.shoes.model = (first.shoes.model ?? 0) % shoeModelCounts[type];
          }), apply("model", "Model", shoes.model, controlsHelper9(...appearanceSettings3[shoes.type]), (first, model) => {
            first.shoes.model = model;
          }), apply9("base", "Upper"), apply9("accent", "Laces and side"), apply10("lace2", "Second lace"), apply9("sole", "Sole"), apply10("patch", "Toe patch"), apply10("tape", "Tape"), apply("loose", "Tied", shoes.loose ?? 0, controlsHelper9("To the top", "One hole short", "Two holes short", "Barely"), (first, loose) => {
            first.shoes.loose = loose;
          }), apply("scuff", "Miles", shoes.scuff ?? 0, controlsHelper9("Fresh", "Walked in", "Some", "Many", "A lot", "Too many", "Done for"), (first, scuff) => {
            first.shoes.scuff = scuff;
          }), jsx(controlsHelper3, {
            children: "Socks"
          }), apply9("sock", "Color"), apply2("sockH", "Height", shoes.sockH, [0, 1], ["Ankle", "Low", "Half way", "High", "Knee"], (first, sockH) => {
            first.shoes.sockH = sockH;
          }, "None"), apply2("slouch", "Folds", shoes.slouch ?? .5, [0, 1], ["Few", "Some", "Many", "Fallen"], (first, slouch) => {
            first.shoes.slouch = slouch;
          }, "Smooth"), apply2("slip", "Right sock", shoes.slip ?? 0, [0, .06], ["Lower", "Low", "Down"], (first, slip) => {
            first.shoes.slip = slip;
          }, "Level")]
        });
      }
  }
}
const controlsTable1 = [{
  v: "people",
  label: "People"
}, {
  v: "crews",
  label: "Crews"
}, {
  v: "records",
  label: "Numbers"
}];
const controlsSettings1 = {
  tab: "people",
  who: "",
  crew: ""
};

export { controlsHelper1, controlsHelper11, controlsHelper2, controlsHelper4, controlsHelper6, controlsHelper7, controlsSettings1, controlsTable1 }
