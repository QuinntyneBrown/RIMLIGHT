// Creator controls and appearance details. See issues 103.

import { jsx } from 'preact/jsx-runtime'
import { NamedRange, OptionGrid, RowGroup, SwatchRow, TextRow, VariantRow, booleanChoices, indexedChoices, nullableChoices } from './controls.js'
import { bandageColor, fabricColors, hairColors, hardwareColors, irisColors, lipColors, skinColors } from './draft/colors.js'
import { asOptions, setOptionalField } from './draft/options.js'
import { Fragment } from 'preact'
import { toggleOptions } from '../../ui/shared/options.js'
import { beadChoices, beadedStyles, bodyMarks, cordChoices, cutFields, edgeStyles, hemLiftChoices, layeredTops, longSleeveTops, moleChoices, shavedStyles, shoeModelNames, tiedStyles, trackFasteners, tuckChoices } from './draft/style.js'
import { accessoryShapes, bottomStyles, browShapes, eyeShapes, facePaintStyles, facialHairStyles, hairStyles, hairlines, headShapes, hemShapes, jawShapes, noseShapes, scarLocations, shavePatterns, shoeModelCounts, shoeStyles, sleeveSeams, teethStyles, topStyles, uniformPatterns } from '../../catalog/validation.js'
import { hasAccessory } from './draft/accessories.js'

function AppearanceControls({
  sec: section,
  look,
  put,
  onText
}) {
  const {
    face,
    hair,
    top,
    bottom,
    shoes
  } = look;
  const value = top.cut ?? {};
  const value2 = bottom.wear ?? {};
  const apply = (id, label, value10, list, callback) => jsx(VariantRow, {
    id,
    label,
    value: value10,
    list,
    onChange: value11 => put(id, value12 => callback(value12, value11))
  });
  const apply2 = (id, label, value10, range, words, callback, least) => jsx(NamedRange, {
    id,
    label,
    value: value10,
    range,
    words,
    least,
    onChange: value11 => put(id, value12 => callback(value12, value11))
  });
  const apply3 = (id, label, value10, colors, callback) => jsx(SwatchRow, {
    id,
    label,
    value: value10,
    colors,
    onChange: value11 => put(id, value12 => callback(value12, value11 ?? colors[0]))
  });
  const apply4 = (id, label, value10, colors, callback) => jsx(SwatchRow, {
    id,
    label,
    none: true,
    value: value10,
    colors,
    onChange: value11 => put(id, value12 => callback(value12, value11))
  });
  const apply5 = (x, y, z) => apply3(y, z, look[x][y] ?? fabricColors[0], fabricColors, (first, second) => {
    first[x][y] = second;
  });
  const apply6 = value10 => (first, second) => setOptionalField(first.top.cut ??= {}, value10, second);
  const apply7 = value10 => (first, second) => setOptionalField(first.bottom.wear ??= {}, value10, second);
  switch (section) {
    case "skin":
      {
        const value3 = look.marks?.find(value10 => value10.kind === "plaster");
        return jsx(Fragment, {
          children: [apply3("skin", "Skin", look.skin, skinColors, (first, skin) => {
            first.skin = skin;
          }), apply2("lines", "Years", Math.max(0, ((face.lines ?? 0) - .2) / .8), [0, 1], ["Some", "Enough", "Plenty", "All of them"], (first, second) => setOptionalField(first.face, "lines", second ? Number((.2 + .8 * second).toFixed(3)) : undefined), "Few"), apply("freckles", "Freckles", !!face.freckles, toggleOptions, (first, second) => setOptionalField(first.face, "freckles", second)), apply("moles", "Moles", face.moles, moleChoices, (first, moles) => {
            first.face.moles = moles;
          }), apply2("tan", "Tan line", look.tan ?? 0, [0, .9], ["Shoulder", "Half way", "Elbow"], (first, second) => setOptionalField(first, "tan", second || undefined), "None"), jsx(RowGroup, {
            children: "Scars and bandages"
          }), apply("scar", "On the face", face.scar, nullableChoices("None", scarLocations), (first, second) => setOptionalField(first.face, "scar", second)), apply("marks", "Arms and legs", look.marks?.map(({
            color: value10,
            ...value11
          }) => value11), bodyMarks, (first, items2) => setOptionalField(first, "marks", items2?.map(value10 => value10.kind === "plaster" ? {
            ...value10,
            color: value3?.color ?? bandageColor
          } : value10))), value3 && apply3("plaster", "Bandage", value3.color ?? bandageColor, [bandageColor, ...fabricColors], (first, color) => {
            for (const item of first.marks ?? []) {
              if (item.kind === "plaster") {
                item.color = color;
              }
            }
          }), jsx(RowGroup, {
            children: "Painted"
          }), apply("paint", "Face", face.paint?.style, nullableChoices("Nothing", facePaintStyles), (first, style) => setOptionalField(first.face, "paint", style && {
            style,
            color: face.paint?.color ?? top.accent
          })), face.paint && apply3("paintc", "Paint", face.paint.color, fabricColors, (first, color) => {
            first.face.paint.color = color;
          }), apply4("nails", "Nails", look.nails, fabricColors, (first, second) => setOptionalField(first, "nails", second))]
        });
      }
    case "face":
      return jsx(Fragment, {
        children: [apply("head", "Shape", face.head, nullableChoices("By the jaw", headShapes), (first, second) => setOptionalField(first.face, "head", second)), apply("jaw", "Jaw", face.jaw, asOptions(jawShapes), (first, jaw) => {
          first.face.jaw = jaw;
        }), apply2("cheeks", "Cheeks", face.cheeks ?? 0, [-1, 1], ["Hollow", "Lean", "Even", "Full", "Round"], (first, cheeks) => {
          first.face.cheeks = cheeks;
        }), apply2("ears", "Ears", face.ears ?? 0, [-1, 1], ["Tiny", "Small", "Even", "Big", "Huge"], (first, ears) => {
          first.face.ears = ears;
        }), jsx(RowGroup, {
          children: "Eyes"
        }), apply("eyes", "Eyes", face.eyes, asOptions(eyeShapes), (first, eyes) => {
          first.face.eyes = eyes;
        }), apply3("iris", "Color", face.eyeColor, irisColors, (first, eyeColor) => {
          first.face.eyeColor = eyeColor;
        }), apply2("gap", "Apart", face.eyeGap ?? 0, [-1, 1], ["Close", "Near", "Even", "Wide", "Far"], (first, eyeGap) => {
          first.face.eyeGap = eyeGap;
        }), apply("brows", "Brows", face.brows, asOptions(browShapes), (first, brows) => {
          first.face.brows = brows;
        }), jsx(RowGroup, {
          children: "Nose and mouth"
        }), apply("nose", "Nose", face.nose, asOptions(noseShapes), (first, nose) => {
          first.face.nose = nose;
        }), apply2("lips", "Lips", face.lips, [0, 1], ["Thin", "Narrow", "Even", "Full", "Big"], (first, lips) => {
          first.face.lips = lips;
        }), apply4("lipstick", "Lipstick", face.lipColor, lipColors, (first, second) => setOptionalField(first.face, "lipColor", second)), apply("teeth", "Teeth", face.teeth ?? "even", asOptions(teethStyles, {
          gap: "A gap",
          chip: "Chipped"
        }), (first, teeth) => {
          first.face.teeth = teeth;
        })]
      });
    case "hair":
      {
        const {
          style: value4,
          beads
        } = hair;
        const matches = value4 === "bald";
        const items = accessoryShapes.filter(item => item === "pencil" || (item === "aerial" ? value4 === "topknot" : !matches && value4 !== "buzz"));
        return jsx(Fragment, {
          children: [jsx(OptionGrid, {
            id: "hair",
            cols: 3,
            items: asOptions(hairStyles),
            value: value4,
            onPick: style => put("hair", value10 => {
              value10.hair.style = style;
            })
          }), apply3("hairc", "Color", hair.color, hairColors, (first, color) => {
            first.hair.color = color;
          }), apply4("tips", "Tips", hair.tips, hairColors, (first, second) => setOptionalField(first.hair, "tips", second)), apply("beard", "Beard", look.facialHair, asOptions(facialHairStyles), (first, facialHair) => {
            first.facialHair = facialHair;
          }), jsx(RowGroup, {
            children: "Done up"
          }), !matches && apply("line", "Hairline", hair.line, nullableChoices("As it grows", hairlines, {
            high: "High"
          }), (first, second) => setOptionalField(first.hair, "line", second)), shavedStyles.has(value4) && apply("shave", "Shaved in", hair.shave, nullableChoices("Nothing", shavePatterns, {
            stripe: "A line",
            twin: "Two lines"
          }), (first, second) => setOptionalField(first.hair, "shave", second)), value4 === "long" && apply2("wave", "Waves", hair.wave ?? .4, [0, 1], ["Straight", "Soft", "Wavy", "Stormy"], (first, wave) => {
            first.hair.wave = wave;
          }), value4 === "fade" && apply("wave", "On top", hair.wave !== 0, booleanChoices("Smooth", "Waves"), (first, second) => {
            first.hair.wave = second ? 1 : 0;
          }), edgeStyles.has(value4) && apply("laid", "Baby hair", !!hair.laid, booleanChoices("Left alone", "Laid down"), (first, second) => setOptionalField(first.hair, "laid", second)), tiedStyles.has(value4) && apply3("tie", "Band", hair.tie ?? fabricColors[0], fabricColors, (first, tie) => {
            first.hair.tie = tie;
          }), beadedStyles.has(value4) && apply("beads", "Beads", beads && {
            ...(beads.metal && {
              metal: true
            }),
            every: beads.every
          }, beadChoices, (first, second) => setOptionalField(first.hair, "beads", second && {
            ...second,
            color: beads && !beads.metal == !second.metal ? beads.color : second.metal ? hardwareColors[0] : top.accent
          })), beadedStyles.has(value4) && beads && apply3("beadc", beads.metal ? "Cuffs in" : "Beads in", beads.color, beads.metal ? hardwareColors : fabricColors, (first, color) => {
            first.hair.beads.color = color;
          }), apply("pin", "Stuck in it", hair.pin, nullableChoices("Nothing", items, {
            aerial: "An antenna",
            pencil: "A pencil"
          }), (first, second) => setOptionalField(first.hair, "pin", second))]
        });
      }
    case "top":
      {
        const apply8 = value10 => cutFields[top.type].includes(value10);
        const value5 = longSleeveTops.has(top.type);
        const [value6, value7] = value.arm ?? [1, 1];
        const [value8, value9] = value.hole ?? [0, 0];
        return jsx(Fragment, {
          children: [apply("type", "Cut", top.type, asOptions(topStyles), (first, type) => {
            first.top.type = type;
            if (layeredTops.has(type)) {
              first.top.under ??= fabricColors[0];
            }
          }), apply("pattern", "Pattern", top.pattern, asOptions(uniformPatterns), (first, pattern) => {
            first.top.pattern = pattern;
          }), apply5("top", "base", "Cloth"), apply5("top", "accent", "Pattern in"), apply5("top", "trim", "Edges"), layeredTops.has(top.type) && apply5("top", "under", "Underneath"), jsx(RowGroup, {
            children: "Print"
          }), jsx(TextRow, {
            id: "number",
            label: "Number",
            value: top.number,
            onClick: () => onText("number")
          }), jsx(TextRow, {
            id: "text",
            label: "Across the chest",
            value: top.text,
            onClick: () => onText("text")
          }), apply8("worn") && apply("worn", "Washed", !!value.worn, booleanChoices("Once", "Too often"), apply6("worn")), jsx(RowGroup, {
            children: "How it sits"
          }), apply8("wide") && apply2("wide", "Room", value.wide ?? 1, [.4, 1.6], ["Tight", "Slim", "Easy", "Loose", "Huge"], apply6("wide")), apply8("long") && apply2("long", "Length", value.long ?? 0, [-.05, .04], ["Short", "Trim", "Even", "Long", "Longest"], apply6("long")), apply8("vee") && apply("vee", "Neck", !!value.vee, booleanChoices("Round", "To a point"), apply6("vee")), apply8("hem") && apply("hem", "Hem", value.hem ?? "level", asOptions(hemShapes, {
            level: "Straight"
          }), apply6("hem")), apply8("tail") && apply2("tail", "At the back", value.tail ?? 0, [0, .05], ["Longer", "Long", "A tail"], (first, second) => apply6("tail")(first, second || undefined), "Even"), apply8("tuck") && !hasAccessory(look, "waist_shirt", "tool_belt", "apron") && apply("tuck", "Tucked in", value.tuck, tuckChoices, apply6("tuck")), apply8("arm") && apply2("arm", "Sleeves", value6, value5 ? [.6, 1] : [.6, 1.5], value5 ? ["Pushed up", "Half way", "Down"] : ["Cap", "Short", "Even", "Long"], (first, second) => apply6("arm")(first, [second, value7])), apply8("arm") && apply2("full", "Sleeve width", value7, [.5, 1.9], ["Tight", "Slim", "Even", "Wide", "Wings"], (first, second) => apply6("arm")(first, [value6, second])), apply8("rolled") && apply("rolled", "Turned up", !!value.rolled, booleanChoices("No", "Once"), apply6("rolled")), apply8("seam") && apply("seam", "Shoulders", value.seam ?? "set", asOptions(sleeveSeams, {
            set: "Sewn in",
            drop: "Dropped"
          }), apply6("seam")), apply8("hole") && apply2("strap", "Straps", value8, [-.1, .06], ["Strings", "Thin", "Even", "Wide"], (first, second) => apply6("hole")(first, [second, value9])), apply8("hole") && apply2("deep", "Armholes", value9, [0, .065], ["Low", "Deep", "Ribs"], (first, second) => apply6("hole")(first, [value8, second]), "Even")]
        });
      }
    case "bottom":
      {
        const matches2 = bottom.type === "track_pants";
        return jsx(Fragment, {
          children: [apply("type", "Cut", bottom.type, asOptions(bottomStyles), (first, type) => {
            first.bottom.type = type;
            if (type === "tights_shorts") {
              first.bottom.under ??= fabricColors[4];
            }
          }), apply("pattern", "Pattern", bottom.pattern, asOptions(uniformPatterns), (first, pattern) => {
            first.bottom.pattern = pattern;
          }), apply5("bottom", "base", "Cloth"), apply5("bottom", "accent", "Pattern in"), apply5("bottom", "trim", "Edges"), bottom.type === "tights_shorts" && apply5("bottom", "under", "Tights"), jsx(RowGroup, {
            children: "How they sit"
          }), apply("satin", "Finish", !!value2.satin, booleanChoices("Matte", "Shiny"), apply7("satin")), !hasAccessory(look, "apron") && apply("lace", "Cord", value2.lace, cordChoices, apply7("lace")), !matches2 && bottom.type !== "joggers" && apply("tug", "One leg up", value2.tug, hemLiftChoices, apply7("tug")), matches2 && apply("snaps", "Ankles", {
            ...(value2.snaps && {
              snaps: true
            }),
            ...(value2.open && {
              open: value2.open
            })
          }, trackFasteners, (first, second) => {
            apply7("snaps")(first, second.snaps);
            apply7("open")(first, second.open);
          }), bottom.type === "cargo_shorts" && apply("flap", "Pockets", value2.flap, [{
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
        const apply9 = (first, second) => apply3(first, second, shoes[first], fabricColors, (first2, second2) => {
          first2.shoes[first] = second2;
        });
        const apply10 = (first, second) => apply4(first, second, shoes[first], fabricColors, (first2, second2) => setOptionalField(first2.shoes, first, second2));
        return jsx(Fragment, {
          children: [apply("type", "Cut", shoes.type, asOptions(shoeStyles), (first, type) => {
            first.shoes.type = type;
            first.shoes.model = (first.shoes.model ?? 0) % shoeModelCounts[type];
          }), apply("model", "Model", shoes.model, indexedChoices(...shoeModelNames[shoes.type]), (first, model) => {
            first.shoes.model = model;
          }), apply9("base", "Upper"), apply9("accent", "Laces and side"), apply10("lace2", "Second lace"), apply9("sole", "Sole"), apply10("patch", "Toe patch"), apply10("tape", "Tape"), apply("loose", "Tied", shoes.loose ?? 0, indexedChoices("To the top", "One hole short", "Two holes short", "Barely"), (first, loose) => {
            first.shoes.loose = loose;
          }), apply("scuff", "Miles", shoes.scuff ?? 0, indexedChoices("Fresh", "Walked in", "Some", "Many", "A lot", "Too many", "Done for"), (first, scuff) => {
            first.shoes.scuff = scuff;
          }), jsx(RowGroup, {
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

export { AppearanceControls }
