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

// Use control IDs as undo keys for the six appearance sections and wrap the shoe model index to fit the selected cut.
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
  const topCut = top.cut ?? {};
  const bottomWear = bottom.wear ?? {};
  const renderVariant = (id, label, value8, list, callback) => jsx(VariantRow, {
    id,
    label,
    value: value8,
    list,
    onChange: value9 => put(id, value10 => callback(value10, value9))
  });
  const renderNamedRange = (id, label, value8, range, words, callback, least) => jsx(NamedRange, {
    id,
    label,
    value: value8,
    range,
    words,
    least,
    onChange: value9 => put(id, value10 => callback(value10, value9))
  });
  const renderColor = (id, label, value8, colors, callback) => jsx(SwatchRow, {
    id,
    label,
    value: value8,
    colors,
    onChange: value9 => put(id, value10 => callback(value10, value9 ?? colors[0]))
  });
  const renderOptionalColor = (id, label, value8, colors, callback) => jsx(SwatchRow, {
    id,
    label,
    none: true,
    value: value8,
    colors,
    onChange: value9 => put(id, value10 => callback(value10, value9))
  });
  const renderGarmentColor = (x, y, z) => renderColor(y, z, look[x][y] ?? fabricColors[0], fabricColors, (first, second) => {
    first[x][y] = second;
  });
  const makeTopCutSetter = value8 => (first, second) => setOptionalField(first.top.cut ??= {}, value8, second);
  const makeBottomWearSetter = value8 => (first, second) => setOptionalField(first.bottom.wear ??= {}, value8, second);
  switch (section) {
    case "skin":
      {
        const value = look.marks?.find(value8 => value8.kind === "plaster");
        return jsx(Fragment, {
          children: [renderColor("skin", "Skin", look.skin, skinColors, (first, skin) => {
            first.skin = skin;
          }), renderNamedRange("lines", "Years", Math.max(0, ((face.lines ?? 0) - .2) / .8), [0, 1], ["Some", "Enough", "Plenty", "All of them"], (first, second) => setOptionalField(first.face, "lines", second ? Number((.2 + .8 * second).toFixed(3)) : undefined), "Few"), renderVariant("freckles", "Freckles", !!face.freckles, toggleOptions, (first, second) => setOptionalField(first.face, "freckles", second)), renderVariant("moles", "Moles", face.moles, moleChoices, (first, moles) => {
            first.face.moles = moles;
          }), renderNamedRange("tan", "Tan line", look.tan ?? 0, [0, .9], ["Shoulder", "Half way", "Elbow"], (first, second) => setOptionalField(first, "tan", second || undefined), "None"), jsx(RowGroup, {
            children: "Scars and bandages"
          }), renderVariant("scar", "On the face", face.scar, nullableChoices("None", scarLocations), (first, second) => setOptionalField(first.face, "scar", second)), renderVariant("marks", "Arms and legs", look.marks?.map(({
            color: value8,
            ...value9
          }) => value9), bodyMarks, (first, items2) => setOptionalField(first, "marks", items2?.map(value8 => value8.kind === "plaster" ? {
            ...value8,
            color: value?.color ?? bandageColor
          } : value8))), value && renderColor("plaster", "Bandage", value.color ?? bandageColor, [bandageColor, ...fabricColors], (first, color) => {
            for (const item of first.marks ?? []) {
              if (item.kind === "plaster") {
                item.color = color;
              }
            }
          }), jsx(RowGroup, {
            children: "Painted"
          }), renderVariant("paint", "Face", face.paint?.style, nullableChoices("Nothing", facePaintStyles), (first, style) => setOptionalField(first.face, "paint", style && {
            style,
            color: face.paint?.color ?? top.accent
          })), face.paint && renderColor("paintc", "Paint", face.paint.color, fabricColors, (first, color) => {
            first.face.paint.color = color;
          }), renderOptionalColor("nails", "Nails", look.nails, fabricColors, (first, second) => setOptionalField(first, "nails", second))]
        });
      }
    case "face":
      return jsx(Fragment, {
        children: [renderVariant("head", "Shape", face.head, nullableChoices("By the jaw", headShapes), (first, second) => setOptionalField(first.face, "head", second)), renderVariant("jaw", "Jaw", face.jaw, asOptions(jawShapes), (first, jaw) => {
          first.face.jaw = jaw;
        }), renderNamedRange("cheeks", "Cheeks", face.cheeks ?? 0, [-1, 1], ["Hollow", "Lean", "Even", "Full", "Round"], (first, cheeks) => {
          first.face.cheeks = cheeks;
        }), renderNamedRange("ears", "Ears", face.ears ?? 0, [-1, 1], ["Tiny", "Small", "Even", "Big", "Huge"], (first, ears) => {
          first.face.ears = ears;
        }), jsx(RowGroup, {
          children: "Eyes"
        }), renderVariant("eyes", "Eyes", face.eyes, asOptions(eyeShapes), (first, eyes) => {
          first.face.eyes = eyes;
        }), renderColor("iris", "Color", face.eyeColor, irisColors, (first, eyeColor) => {
          first.face.eyeColor = eyeColor;
        }), renderNamedRange("gap", "Apart", face.eyeGap ?? 0, [-1, 1], ["Close", "Near", "Even", "Wide", "Far"], (first, eyeGap) => {
          first.face.eyeGap = eyeGap;
        }), renderVariant("brows", "Brows", face.brows, asOptions(browShapes), (first, brows) => {
          first.face.brows = brows;
        }), jsx(RowGroup, {
          children: "Nose and mouth"
        }), renderVariant("nose", "Nose", face.nose, asOptions(noseShapes), (first, nose) => {
          first.face.nose = nose;
        }), renderNamedRange("lips", "Lips", face.lips, [0, 1], ["Thin", "Narrow", "Even", "Full", "Big"], (first, lips) => {
          first.face.lips = lips;
        }), renderOptionalColor("lipstick", "Lipstick", face.lipColor, lipColors, (first, second) => setOptionalField(first.face, "lipColor", second)), renderVariant("teeth", "Teeth", face.teeth ?? "even", asOptions(teethStyles, {
          gap: "A gap",
          chip: "Chipped"
        }), (first, teeth) => {
          first.face.teeth = teeth;
        })]
      });
    case "hair":
      {
        const {
          style: value2,
          beads
        } = hair;
        const matches = value2 === "bald";
        const items = accessoryShapes.filter(item => item === "pencil" || (item === "aerial" ? value2 === "topknot" : !matches && value2 !== "buzz"));
        return jsx(Fragment, {
          children: [jsx(OptionGrid, {
            id: "hair",
            cols: 3,
            items: asOptions(hairStyles),
            value: value2,
            onPick: style => put("hair", value8 => {
              value8.hair.style = style;
            })
          }), renderColor("hairc", "Color", hair.color, hairColors, (first, color) => {
            first.hair.color = color;
          }), renderOptionalColor("tips", "Tips", hair.tips, hairColors, (first, second) => setOptionalField(first.hair, "tips", second)), renderVariant("beard", "Beard", look.facialHair, asOptions(facialHairStyles), (first, facialHair) => {
            first.facialHair = facialHair;
          }), jsx(RowGroup, {
            children: "Done up"
          }), !matches && renderVariant("line", "Hairline", hair.line, nullableChoices("As it grows", hairlines, {
            high: "High"
          }), (first, second) => setOptionalField(first.hair, "line", second)), shavedStyles.has(value2) && renderVariant("shave", "Shaved in", hair.shave, nullableChoices("Nothing", shavePatterns, {
            stripe: "A line",
            twin: "Two lines"
          }), (first, second) => setOptionalField(first.hair, "shave", second)), value2 === "long" && renderNamedRange("wave", "Waves", hair.wave ?? .4, [0, 1], ["Straight", "Soft", "Wavy", "Stormy"], (first, wave) => {
            first.hair.wave = wave;
          }), value2 === "fade" && renderVariant("wave", "On top", hair.wave !== 0, booleanChoices("Smooth", "Waves"), (first, second) => {
            first.hair.wave = second ? 1 : 0;
          }), edgeStyles.has(value2) && renderVariant("laid", "Baby hair", !!hair.laid, booleanChoices("Left alone", "Laid down"), (first, second) => setOptionalField(first.hair, "laid", second)), tiedStyles.has(value2) && renderColor("tie", "Band", hair.tie ?? fabricColors[0], fabricColors, (first, tie) => {
            first.hair.tie = tie;
          }), beadedStyles.has(value2) && renderVariant("beads", "Beads", beads && {
            ...(beads.metal && {
              metal: true
            }),
            every: beads.every
          }, beadChoices, (first, second) => setOptionalField(first.hair, "beads", second && {
            ...second,
            color: beads && !beads.metal == !second.metal ? beads.color : second.metal ? hardwareColors[0] : top.accent
          })), beadedStyles.has(value2) && beads && renderColor("beadc", beads.metal ? "Cuffs in" : "Beads in", beads.color, beads.metal ? hardwareColors : fabricColors, (first, color) => {
            first.hair.beads.color = color;
          }), renderVariant("pin", "Stuck in it", hair.pin, nullableChoices("Nothing", items, {
            aerial: "An antenna",
            pencil: "A pencil"
          }), (first, second) => setOptionalField(first.hair, "pin", second))]
        });
      }
    case "top":
      {
        const apply = value8 => cutFields[top.type].includes(value8);
        const value3 = longSleeveTops.has(top.type);
        const [value4, value5] = topCut.arm ?? [1, 1];
        const [value6, value7] = topCut.hole ?? [0, 0];
        return jsx(Fragment, {
          children: [renderVariant("type", "Cut", top.type, asOptions(topStyles), (first, type) => {
            first.top.type = type;
            if (layeredTops.has(type)) {
              first.top.under ??= fabricColors[0];
            }
          }), renderVariant("pattern", "Pattern", top.pattern, asOptions(uniformPatterns), (first, pattern) => {
            first.top.pattern = pattern;
          }), renderGarmentColor("top", "base", "Cloth"), renderGarmentColor("top", "accent", "Pattern in"), renderGarmentColor("top", "trim", "Edges"), layeredTops.has(top.type) && renderGarmentColor("top", "under", "Underneath"), jsx(RowGroup, {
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
          }), apply("worn") && renderVariant("worn", "Washed", !!topCut.worn, booleanChoices("Once", "Too often"), makeTopCutSetter("worn")), jsx(RowGroup, {
            children: "How it sits"
          }), apply("wide") && renderNamedRange("wide", "Room", topCut.wide ?? 1, [.4, 1.6], ["Tight", "Slim", "Easy", "Loose", "Huge"], makeTopCutSetter("wide")), apply("long") && renderNamedRange("long", "Length", topCut.long ?? 0, [-.05, .04], ["Short", "Trim", "Even", "Long", "Longest"], makeTopCutSetter("long")), apply("vee") && renderVariant("vee", "Neck", !!topCut.vee, booleanChoices("Round", "To a point"), makeTopCutSetter("vee")), apply("hem") && renderVariant("hem", "Hem", topCut.hem ?? "level", asOptions(hemShapes, {
            level: "Straight"
          }), makeTopCutSetter("hem")), apply("tail") && renderNamedRange("tail", "At the back", topCut.tail ?? 0, [0, .05], ["Longer", "Long", "A tail"], (first, second) => makeTopCutSetter("tail")(first, second || undefined), "Even"), apply("tuck") && !hasAccessory(look, "waist_shirt", "tool_belt", "apron") && renderVariant("tuck", "Tucked in", topCut.tuck, tuckChoices, makeTopCutSetter("tuck")), apply("arm") && renderNamedRange("arm", "Sleeves", value4, value3 ? [.6, 1] : [.6, 1.5], value3 ? ["Pushed up", "Half way", "Down"] : ["Cap", "Short", "Even", "Long"], (first, second) => makeTopCutSetter("arm")(first, [second, value5])), apply("arm") && renderNamedRange("full", "Sleeve width", value5, [.5, 1.9], ["Tight", "Slim", "Even", "Wide", "Wings"], (first, second) => makeTopCutSetter("arm")(first, [value4, second])), apply("rolled") && renderVariant("rolled", "Turned up", !!topCut.rolled, booleanChoices("No", "Once"), makeTopCutSetter("rolled")), apply("seam") && renderVariant("seam", "Shoulders", topCut.seam ?? "set", asOptions(sleeveSeams, {
            set: "Sewn in",
            drop: "Dropped"
          }), makeTopCutSetter("seam")), apply("hole") && renderNamedRange("strap", "Straps", value6, [-.1, .06], ["Strings", "Thin", "Even", "Wide"], (first, second) => makeTopCutSetter("hole")(first, [second, value7])), apply("hole") && renderNamedRange("deep", "Armholes", value7, [0, .065], ["Low", "Deep", "Ribs"], (first, second) => makeTopCutSetter("hole")(first, [value6, second]), "Even")]
        });
      }
    case "bottom":
      {
        const matches2 = bottom.type === "track_pants";
        return jsx(Fragment, {
          children: [renderVariant("type", "Cut", bottom.type, asOptions(bottomStyles), (first, type) => {
            first.bottom.type = type;
            if (type === "tights_shorts") {
              first.bottom.under ??= fabricColors[4];
            }
          }), renderVariant("pattern", "Pattern", bottom.pattern, asOptions(uniformPatterns), (first, pattern) => {
            first.bottom.pattern = pattern;
          }), renderGarmentColor("bottom", "base", "Cloth"), renderGarmentColor("bottom", "accent", "Pattern in"), renderGarmentColor("bottom", "trim", "Edges"), bottom.type === "tights_shorts" && renderGarmentColor("bottom", "under", "Tights"), jsx(RowGroup, {
            children: "How they sit"
          }), renderVariant("satin", "Finish", !!bottomWear.satin, booleanChoices("Matte", "Shiny"), makeBottomWearSetter("satin")), !hasAccessory(look, "apron") && renderVariant("lace", "Cord", bottomWear.lace, cordChoices, makeBottomWearSetter("lace")), !matches2 && bottom.type !== "joggers" && renderVariant("tug", "One leg up", bottomWear.tug, hemLiftChoices, makeBottomWearSetter("tug")), matches2 && renderVariant("snaps", "Ankles", {
            ...(bottomWear.snaps && {
              snaps: true
            }),
            ...(bottomWear.open && {
              open: bottomWear.open
            })
          }, trackFasteners, (first, second) => {
            makeBottomWearSetter("snaps")(first, second.snaps);
            makeBottomWearSetter("open")(first, second.open);
          }), bottom.type === "cargo_shorts" && renderVariant("flap", "Pockets", bottomWear.flap, [{
            v: undefined,
            label: "Both shut"
          }, {
            v: 0,
            label: "Left open"
          }, {
            v: 1,
            label: "Right open"
          }], makeBottomWearSetter("flap"))]
        });
      }
    case "shoes":
      {
        const apply2 = (first, second) => renderColor(first, second, shoes[first], fabricColors, (first2, second2) => {
          first2.shoes[first] = second2;
        });
        const apply3 = (first, second) => renderOptionalColor(first, second, shoes[first], fabricColors, (first2, second2) => setOptionalField(first2.shoes, first, second2));
        return jsx(Fragment, {
          children: [renderVariant("type", "Cut", shoes.type, asOptions(shoeStyles), (first, type) => {
            first.shoes.type = type;
            first.shoes.model = (first.shoes.model ?? 0) % shoeModelCounts[type];
          }), renderVariant("model", "Model", shoes.model, indexedChoices(...shoeModelNames[shoes.type]), (first, model) => {
            first.shoes.model = model;
          }), apply2("base", "Upper"), apply2("accent", "Laces and side"), apply3("lace2", "Second lace"), apply2("sole", "Sole"), apply3("patch", "Toe patch"), apply3("tape", "Tape"), renderVariant("loose", "Tied", shoes.loose ?? 0, indexedChoices("To the top", "One hole short", "Two holes short", "Barely"), (first, loose) => {
            first.shoes.loose = loose;
          }), renderVariant("scuff", "Miles", shoes.scuff ?? 0, indexedChoices("Fresh", "Walked in", "Some", "Many", "A lot", "Too many", "Done for"), (first, scuff) => {
            first.shoes.scuff = scuff;
          }), jsx(RowGroup, {
            children: "Socks"
          }), apply2("sock", "Color"), renderNamedRange("sockH", "Height", shoes.sockH, [0, 1], ["Ankle", "Low", "Half way", "High", "Knee"], (first, sockH) => {
            first.shoes.sockH = sockH;
          }, "None"), renderNamedRange("slouch", "Folds", shoes.slouch ?? .5, [0, 1], ["Few", "Some", "Many", "Fallen"], (first, slouch) => {
            first.shoes.slouch = slouch;
          }, "Smooth"), renderNamedRange("slip", "Right sock", shoes.slip ?? 0, [0, .06], ["Lower", "Low", "Down"], (first, slip) => {
            first.shoes.slip = slip;
          }, "Level")]
        });
      }
  }
}

export { AppearanceControls }
