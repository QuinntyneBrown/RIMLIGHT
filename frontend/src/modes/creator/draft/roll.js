// Appearance presets, editor options, randomization and identities. See issues 103, 104.

import { crewChoices, ratingPresets } from './presets.js'
import { ratingKeys } from '../../../catalog/rules.js'
import { clamp, randomIndex, randomRange } from '../../../match/math.js'
import { browShapes, createCustomAthlete, eyeShapes, facePaintStyles, hairStyles, hairlines, jawShapes, noseShapes, ratingBounds, scarLocations, shavePatterns, shoeModelCounts, signatureTricks } from '../../../catalog/validation.js'
import { bandageColor, hairColors, irisColors, lipColors, skinColors } from './colors.js'
import { beadChoices, beadedStyles, bodyMarks, cordChoices, cutFields, hemLiftChoices, lowShoes, moleChoices, shavedStyles, tiedStyles, trackFasteners } from './style.js'
import { setOptionalField } from './options.js'
import { chalkWhite, characterThemes, charcoal, cutTemplates, familyNames, firstNames, flowingHair, goldMetal, headPools, longCuts, minimumDunkRating, shortCuts, silverMetal, texturedHair } from './themes.js'
import { perkIds, roster } from '../../../catalog/roster.js'
import { accessorySlots, fitCollar, hasAccessory } from './accessories.js'
import { dunks, emotes } from '../../../catalog/moves.js'
import { CreatorRandom } from './random.js'

const hasChest = player => player.body.chest > .1;
const colorDarkness = hex => 1 - (parseInt(hex.slice(1, 3), 16) * .3 + parseInt(hex.slice(3, 5), 16) * .59 + parseInt(hex.slice(5, 7), 16) * .11) / 255;
const sectionRollers = {
  skills(random, player) {
    const ratingPreset = ratingPresets[random.any(random.trade.play)];
    player.pos = ratingPreset.pos;
    player.stats = {
      ...ratingPreset.stats
    };
    for (let index = 0; index < 7; index++) {
      const value = random.any(ratingKeys);
      const value2 = random.any(ratingKeys);
      const minValue = Math.min(2 + randomIndex(random, 7), ratingBounds[1] - player.stats[value], player.stats[value2] - ratingBounds[0]);
      if (value !== value2 && minValue > 0) {
        player.stats[value] += minValue;
        player.stats[value2] -= minValue;
      }
    }
  },
  body(random, player) {
    const {
      bulk,
      young
    } = random.trade;
    const value = random.is(.5);
    const [value2, value3] = young ? [1.64, 1.78] : {
      GUARD: [1.68, 1.88],
      WING: [1.8, 2],
      BIG: [1.94, 2.14]
    }[player.pos];
    const bulk2 = Number((random.near(...bulk) * (value ? .88 : 1)).toFixed(3));
    player.body = {
      height: clamp(Number((random.near(value2, value3) * (value ? .965 : 1)).toFixed(3)), 1.62, 2.18),
      bulk: bulk2,
      muscle: young ? random.near(.15, .55) : random.near(.3, 1),
      shoulders: value ? random.near(.88, 1.06) : random.near(.94, 1.17),
      hips: value ? random.near(.96, 1.14) : random.near(.88, 1.06),
      chest: value ? young ? random.near(.16, .3) : random.near(.24, .62) : 0,
      belly: bulk2 > .62 ? random.near(.15, .85) : 0,
      legs: random.near(.98, 1.08),
      arms: random.near(.96, 1.08),
      head: young ? random.near(1.05, 1.12) : random.near(.95, 1.05)
    };
  },
  skin(random, player) {
    const {
      look
    } = player;
    const {
      trade: {
        paint: random2,
        years: random3,
        young: random4,
        word: random5
      },
      palette
    } = random;
    const value = randomIndex(random, skinColors.length);
    const value2 = random3 ? random.near(...random3) : random.is(.28) ? random.near(.3, .56) : 0;
    const value3 = random.is(random4 ? .75 : .22) ? structuredClone(random.any(bodyMarks.slice(1)).v) : undefined;
    look.skin = skinColors[value];
    look.face.eyeColor = irisColors[randomIndex(random, value > 5 ? 3 : irisColors.length)];
    look.face.moles = random.is(.5) ? structuredClone(random.any(moleChoices.slice(1)).v) : [];
    setOptionalField(look.face, "lines", value2 > .27 && value2);
    setOptionalField(look.face, "freckles", random.is(value < 6 ? .3 : .08));
    setOptionalField(look.face, "scar", random.is(.1) && random.any(scarLocations));
    setOptionalField(look.face, "paint", random.is(random2 * .45) && {
      style: random.any(facePaintStyles),
      color: palette[2]
    });
    setOptionalField(look, "nails", random.is(random2 * (hasChest(player) ? 1 : .5)) && palette[random.is(.7) ? 2 : 1]);
    setOptionalField(look, "tan", value < 8 && random.is(random5 === "TIDE" ? .7 : .12) && random.near(.4, .62));
    for (const item of value3 ?? []) {
      if (item.kind === "plaster") {
        item.color = random.is(.5) ? bandageColor : palette[2];
      }
    }
    setOptionalField(look, "marks", value3);
  },
  face(random, player) {
    const {
      look: {
        face: player2
      },
      body
    } = player;
    const value = hasChest(player);
    const value2 = player2.lines ?? 0;
    const value3 = random.any(headPools[value ? "her" : value2 > .5 ? "old" : body.head > 1.05 ? "young" : body.bulk > .66 ? "heavy" : body.bulk > .42 ? "strong" : "thin"]);
    const face = roster.find(item => item.look.face.head === value3).look.face;
    const value4 = random.any(["eyes", "nose", "brows"]);
    const apply = (x, y, z, w) => x === value4 || random.is(.3) ? random.any(z.filter(item => item !== y && (!value || item !== w))) : y;
    player2.head = value3;
    player2.eyes = apply("eyes", face.eyes, eyeShapes);
    player2.nose = apply("nose", face.nose, noseShapes, "hook");
    player2.brows = apply("brows", face.brows, browShapes, "thick");
    player2.jaw = random.is(.3) ? random.any(jawShapes.filter(item => !value || item !== "heavy")) : face.jaw;
    player2.lips = clamp(Number((face.lips + randomRange(random, -.15, .15)).toFixed(2)), .15, 1);
    player2.cheeks = random.near(-.45, value ? .35 : .5);
    player2.eyeGap = random.near(-.6, .6);
    player2.ears = random.near(-.7, .7);
    player2.teeth = random.is(.12) ? "gap" : random.is(.06) ? "chip" : "even";
    setOptionalField(player2, "lipColor", value && random.is(.45) && random.any(lipColors));
  },
  hair(random, player) {
    const {
      look,
      body
    } = player;
    const value = hasChest(player);
    const {
      trade,
      palette: [random2, random3, random4]
    } = random;
    const value2 = colorDarkness(look.skin);
    const value3 = look.face.lines ?? 0;
    const value4 = random.is(clamp(1.5 * value2 - .12, .1, .88)) ? texturedHair : flowingHair;
    const style = random.any(hairStyles.filter(item => !(value ? shortCuts : longCuts).includes(item) && (value4.includes(item) || item === "bald" && value3 > .4)));
    const value5 = value3 > .45 && random.is(value3);
    const value6 = !value5 && random.is(.08 + .55 * trade.paint);
    const options2 = {
      style,
      color: value5 ? random.any(["#b8b4ae", "#f4efe6"]) : value6 ? random.any([random4, random3 === "#fdf8f2" ? random2 : random3, "#efe0bd"]) : random.any((value2 > .5 ? hairColors.slice(0, 3) : value2 > .3 ? hairColors.slice(0, 5) : [...hairColors.slice(1, 7), "#a63a22"]).filter(item => Math.abs(colorDarkness(item) - value2) > .17 - .15 * value2))
    };
    if (!value6 && !value5 && random.is(.24)) {
      options2.tips = random.is(.6) ? random4 : random.any(hairColors.slice(4, 8));
    }
    if (random.is(.3)) {
      options2.line = value3 > .5 && !value ? "high" : random.any(value ? hairlines.slice(0, 2) : hairlines.slice(2));
    }
    if (shavedStyles.has(style) && random.is(.35)) {
      options2.shave = random.any(shavePatterns);
    }
    if (beadedStyles.has(style) && random.is(.6)) {
      const value7 = random.any(beadChoices.slice(1)).v;
      options2.beads = {
        ...value7,
        color: value7.metal ? random.any([goldMetal, silverMetal]) : random4
      };
    }
    if (tiedStyles.has(style)) {
      options2.tie = random.is(.7) ? random4 : random3;
    }
    if (tiedStyles.has(style) && value && value2 > .3 && random.is(.4)) {
      options2.laid = true;
    }
    if (style === "long") {
      options2.wave = random.near(0, .9);
    }
    if (trade.pin && random.is(.5)) {
      options2.pin = trade.pin;
    }
    look.hair = options2;
    const value8 = value3 > .5 ? ["full_beard", "beard", "mustache", "goatee", "muttonchops"] : ["stubble", "stubble", "goatee", "mustache", "beard", "chinstrap"];
    look.facialHair = value || body.head > 1.05 || !random.is(body.bulk > .6 || value3 ? .7 : .45) ? "none" : random.any(value8);
  },
  top(random, player) {
    const {
      trade,
      palette: [base, trim, accent,, random2]
    } = random;
    const type = random.early(trade.tops);
    const cut = structuredClone(cutTemplates[random.any(trade.cuts)]);
    const cutField = cutFields[type];
    const value = cutField.includes("tuck");
    for (const item of Object.keys(cut)) {
      if (!cutField.includes(item)) {
        delete cut[item];
      }
    }
    setOptionalField(cut, "vee", cutField.includes("vee") && random.is(.25));
    setOptionalField(cut, "worn", value && random.is(.25 * trade.used));
    player.look.top = {
      type,
      base,
      trim,
      accent,
      pattern: !value && random.is(.6) ? "solid" : random.early(trade.patterns),
      under: random.is(.6) ? random2 : trim,
      number: random.is(.12) ? `0${randomIndex(random, 10)}` : String(randomIndex(random, 100)),
      cut,
      ...(value && random.is(.5) ? {
        text: trade.word
      } : {})
    };
  },
  bottom(random, player) {
    const {
      trade,
      palette: [random2, random3, random4, random5]
    } = random;
    const type = random.early(trade.bottoms);
    const value = random.is(.3);
    const value2 = type === "track_pants" || type === "joggers";
    const wear = type === "track_pants" ? structuredClone(random.any(trackFasteners).v) : {};
    setOptionalField(wear, "tug", !value2 && random.is(.3) && structuredClone(random.any(hemLiftChoices.slice(1)).v));
    setOptionalField(wear, "lace", random.is(.4) && structuredClone(random.any(cordChoices.slice(1)).v));
    if (type === "cargo_shorts" && random.is(.3)) {
      wear.flap = random.is(.5) ? 0 : 1;
    }
    if (["track_pants", "shorts", "short_shorts"].includes(type) && random.is(.3)) {
      wear.satin = true;
    }
    player.look.bottom = {
      type,
      base: value ? random2 : random5,
      trim: value ? random3 : random4,
      accent: value ? random4 : random2,
      pattern: random.is(.45) ? "sides" : random.is(.6) ? "solid" : random.any(trade.patterns),
      under: value ? random5 : random4,
      wear
    };
  },
  shoes(random, player) {
    const {
      trade: {
        shoes: random2,
        used: random3
      },
      palette: [random4, random5, patch, random6, random7]
    } = random;
    const type = random.early(random2);
    const base = random.any([random7, random7, random6, patch, random4]);
    player.look.shoes = {
      type,
      base,
      sole: base === random7 && random.is(.4) ? patch : random7,
      accent: base === patch ? random5 : patch,
      sock: random.is(.65) ? random7 : random.is(.5) ? random4 : patch,
      sockH: random.near(.1, lowShoes.has(type) ? .7 : .95),
      model: randomIndex(random, shoeModelCounts[type]),
      slouch: random.is(.35) ? 0 : random.near(.2, 1),
      ...(random.is(.3) ? {
        lace2: base === random4 ? random5 : random4
      } : {}),
      ...(random.is(.14 * random3) ? {
        patch
      } : {}),
      ...(random.is(.12 * random3) ? {
        tape: chalkWhite
      } : {}),
      ...(random.is(.25) ? {
        loose: 1 + randomIndex(random, 2)
      } : {}),
      ...(random3 > .55 ? {
        scuff: 1 + randomIndex(random, 5)
      } : {}),
      ...(random.is(.25) ? {
        slip: random.near(.015, .05)
      } : {})
    };
  },
  extras(random, player) {
    const {
      look
    } = player;
    const {
      trade,
      palette: [random2, random3, random4, random5, random6]
    } = random;
    const value = look.bottom.type === "joggers" || look.bottom.type === "track_pants";
    const seen = new Set();
    look.acc = [];
    for (const [type, item, ...item2] of trade.acc) {
      const {
        id
      } = accessorySlots.find(item3 => item3.items.includes(type));
      if (seen.has(id) || look.acc.length > 4 || !random.is(item * 1.25) || value && /knee|leg/.test(type) || type === "flower" && (!hasChest(player) || shavedStyles.has(look.hair.style)) || id === "head" && (look.hair.pin || look.hair.style === "flattop")) {
        continue;
      }
      seen.add(id);
      const color = /chain|earrings|pendant|watch/.test(type) ? random.any([goldMetal, silverMetal]) : /tattoo/.test(type) ? charcoal : /tape/.test(type) ? random.is(.7) ? chalkWhite : random4 : /glasses|shades/.test(type) ? random.is(.5) ? random5 : random4 : type === "towel" ? random6 : random.is(.6) ? random4 : random2;
      const event = {
        type,
        color,
        color2: color === random3 ? random4 : random3
      };
      if (item2.length > 1 || item2.length && random.is(.6)) {
        event.kind = random.any(item2);
      }
      if (/tape|towel/.test(type) && random.is(.5)) {
        event.text = random.any(type === "towel" ? ["SECONDS", "SHOWER", "MINE", "DRY"] : ["FLY!", "JUMP", "UP", "BOOM", "NOPE", "GO", "AGAIN"]);
      }
      look.acc.push(event);
    }
    setOptionalField(look, "carry", !hasAccessory(look, "apron", "tool_belt", "waist_shirt") && random.is(.6) && random.any(trade.carry));
    setOptionalField(look, "pinned", !hasAccessory(look, "towel", "scarf", "pendant", "chain_heavy") && random.is(.4) && trade.pinned);
    fitCollar(look);
    if (look.top.cut?.low) {
      delete look.top.cut.tuck;
    }
  },
  moves(random, player) {
    Object.assign(player, {
      perk: random.any(perkIds),
      sigTrick: random.any(signatureTricks),
      sigDunk: random.any(dunks.filter(item => item.need <= Math.max(minimumDunkRating, player.stats.dunk))).id,
      taunt: random.any(emotes).id,
      hand: random.is(.8) ? "R" : "L",
      release: random.near(.9, 1.14),
      voice: hasChest(player) ? random.near(1, 1.36) : random.near(.72, 1.14)
    });
  },
  name(random, player, customs) {
    const {
      nicks,
      from,
      quote,
      bio
    } = random.trade;
    const apply = value => value.filter(item => customs.every(item2 => item2.nick !== item));
    const values = apply(nicks);
    Object.assign(player, {
      crew: random.any(crewChoices).v,
      nick: random.any(values.length ? values : apply(characterThemes.flatMap(value => value.nicks))),
      name: `${random.any(firstNames[hasChest(player) ? 1 : 0])} ${random.any(familyNames)}`,
      from,
      quote,
      bio
    });
  }
};
const creatorSeed = () => Math.floor(Math.random() * 2 ** 32);
function rollAthlete(id, customs, seed = creatorSeed()) {
  const customAthlete = createCustomAthlete(id);
  const creatorRandom = new CreatorRandom(seed);
  for (const item of ["skills", "body", "skin", "face", "hair", "top", "bottom", "shoes", "extras", "moves", "name"]) {
    sectionRollers[item](creatorRandom, customAthlete, customs);
  }
  return customAthlete;
}
function rollSection(player, section, customs, seed = creatorSeed()) {
  const value = structuredClone(player);
  const creatorRandom = new CreatorRandom(seed);
  const {
    base,
    trim,
    accent
  } = value.look.top;
  if (section !== "top") {
    creatorRandom.palette = [base, trim, accent, creatorRandom.any([charcoal, "#15141c", "#363a63", "#fbe9cc"]), "#fdf8f2"];
  }
  sectionRollers[section](creatorRandom, value, customs);
  return value;
}
// Pick a random nickname from the combined nickname lists after filtering to the name prompt's length limit.
const suggestPlayerName = maxLength => new CreatorRandom(creatorSeed()).any(characterThemes.flatMap(value => value.nicks).filter(values => values.length <= maxLength));

export { rollAthlete, rollSection, suggestPlayerName }
