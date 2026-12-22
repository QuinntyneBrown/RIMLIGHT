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
// Apply each section’s seeded choices in place, limiting Extras to five distinct accessory slots and removing the tuck when neckwear lowers the collar.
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
      bulk: bulkRange,
      young: isYoung
    } = random.trade;
    const withChest = random.is(.5);
    const [minHeightMeters, maxHeightMeters] = isYoung ? [1.64, 1.78] : {
      GUARD: [1.68, 1.88],
      WING: [1.8, 2],
      BIG: [1.94, 2.14]
    }[player.pos];
    const bulk = Number((random.near(...bulkRange) * (withChest ? .88 : 1)).toFixed(3));
    player.body = {
      height: clamp(Number((random.near(minHeightMeters, maxHeightMeters) * (withChest ? .965 : 1)).toFixed(3)), 1.62, 2.18),
      bulk,
      muscle: isYoung ? random.near(.15, .55) : random.near(.3, 1),
      shoulders: withChest ? random.near(.88, 1.06) : random.near(.94, 1.17),
      hips: withChest ? random.near(.96, 1.14) : random.near(.88, 1.06),
      chest: withChest ? isYoung ? random.near(.16, .3) : random.near(.24, .62) : 0,
      belly: bulk > .62 ? random.near(.15, .85) : 0,
      legs: random.near(.98, 1.08),
      arms: random.near(.96, 1.08),
      head: isYoung ? random.near(1.05, 1.12) : random.near(.95, 1.05)
    };
  },
  skin(random, player) {
    const {
      look
    } = player;
    const {
      trade: {
        paint: paintWeight,
        years: ageLineRange,
        young: isYoung,
        word: jerseyWord
      },
      palette
    } = random;
    const skinIndex = randomIndex(random, skinColors.length);
    const lineIntensity = ageLineRange ? random.near(...ageLineRange) : random.is(.28) ? random.near(.3, .56) : 0;
    const marks = random.is(isYoung ? .75 : .22) ? structuredClone(random.any(bodyMarks.slice(1)).v) : undefined;
    look.skin = skinColors[skinIndex];
    look.face.eyeColor = irisColors[randomIndex(random, skinIndex > 5 ? 3 : irisColors.length)];
    look.face.moles = random.is(.5) ? structuredClone(random.any(moleChoices.slice(1)).v) : [];
    setOptionalField(look.face, "lines", lineIntensity > .27 && lineIntensity);
    setOptionalField(look.face, "freckles", random.is(skinIndex < 6 ? .3 : .08));
    setOptionalField(look.face, "scar", random.is(.1) && random.any(scarLocations));
    setOptionalField(look.face, "paint", random.is(paintWeight * .45) && {
      style: random.any(facePaintStyles),
      color: palette[2]
    });
    setOptionalField(look, "nails", random.is(paintWeight * (hasChest(player) ? 1 : .5)) && palette[random.is(.7) ? 2 : 1]);
    setOptionalField(look, "tan", skinIndex < 8 && random.is(jerseyWord === "TIDE" ? .7 : .12) && random.near(.4, .62));
    for (const item of marks ?? []) {
      if (item.kind === "plaster") {
        item.color = random.is(.5) ? bandageColor : palette[2];
      }
    }
    setOptionalField(look, "marks", marks);
  },
  face(random, player) {
    const {
      look: {
        face
      },
      body
    } = player;
    const hasChestProfile = hasChest(player);
    const lineIntensity = face.lines ?? 0;
    const headShape = random.any(headPools[hasChestProfile ? "her" : lineIntensity > .5 ? "old" : body.head > 1.05 ? "young" : body.bulk > .66 ? "heavy" : body.bulk > .42 ? "strong" : "thin"]);
    const referenceFace = roster.find(item => item.look.face.head === headShape).look.face;
    const featureToVary = random.any(["eyes", "nose", "brows"]);
    const chooseFeature = (x, y, z, w) => x === featureToVary || random.is(.3) ? random.any(z.filter(item => item !== y && (!hasChestProfile || item !== w))) : y;
    face.head = headShape;
    face.eyes = chooseFeature("eyes", referenceFace.eyes, eyeShapes);
    face.nose = chooseFeature("nose", referenceFace.nose, noseShapes, "hook");
    face.brows = chooseFeature("brows", referenceFace.brows, browShapes, "thick");
    face.jaw = random.is(.3) ? random.any(jawShapes.filter(item => !hasChestProfile || item !== "heavy")) : referenceFace.jaw;
    face.lips = clamp(Number((referenceFace.lips + randomRange(random, -.15, .15)).toFixed(2)), .15, 1);
    face.cheeks = random.near(-.45, hasChestProfile ? .35 : .5);
    face.eyeGap = random.near(-.6, .6);
    face.ears = random.near(-.7, .7);
    face.teeth = random.is(.12) ? "gap" : random.is(.06) ? "chip" : "even";
    setOptionalField(face, "lipColor", hasChestProfile && random.is(.45) && random.any(lipColors));
  },
  hair(random, player) {
    const {
      look,
      body
    } = player;
    const hasChestProfile = hasChest(player);
    const {
      trade: theme,
      palette: [baseColor, trimColor, accentColor]
    } = random;
    const skinDarkness = colorDarkness(look.skin);
    const lineIntensity = look.face.lines ?? 0;
    const stylePool = random.is(clamp(1.5 * skinDarkness - .12, .1, .88)) ? texturedHair : flowingHair;
    const hairStyle = random.any(hairStyles.filter(item => !(hasChestProfile ? shortCuts : longCuts).includes(item) && (stylePool.includes(item) || item === "bald" && lineIntensity > .4)));
    const isGray = lineIntensity > .45 && random.is(lineIntensity);
    const isDyed = !isGray && random.is(.08 + .55 * theme.paint);
    const hair = {
      style: hairStyle,
      color: isGray ? random.any(["#b8b4ae", "#f4efe6"]) : isDyed ? random.any([accentColor, trimColor === "#fdf8f2" ? baseColor : trimColor, "#efe0bd"]) : random.any((skinDarkness > .5 ? hairColors.slice(0, 3) : skinDarkness > .3 ? hairColors.slice(0, 5) : [...hairColors.slice(1, 7), "#a63a22"]).filter(item => Math.abs(colorDarkness(item) - skinDarkness) > .17 - .15 * skinDarkness))
    };
    if (!isDyed && !isGray && random.is(.24)) {
      hair.tips = random.is(.6) ? accentColor : random.any(hairColors.slice(4, 8));
    }
    if (random.is(.3)) {
      hair.line = lineIntensity > .5 && !hasChestProfile ? "high" : random.any(hasChestProfile ? hairlines.slice(0, 2) : hairlines.slice(2));
    }
    if (shavedStyles.has(hairStyle) && random.is(.35)) {
      hair.shave = random.any(shavePatterns);
    }
    if (beadedStyles.has(hairStyle) && random.is(.6)) {
      const value = random.any(beadChoices.slice(1)).v;
      hair.beads = {
        ...value,
        color: value.metal ? random.any([goldMetal, silverMetal]) : accentColor
      };
    }
    if (tiedStyles.has(hairStyle)) {
      hair.tie = random.is(.7) ? accentColor : trimColor;
    }
    if (tiedStyles.has(hairStyle) && hasChestProfile && skinDarkness > .3 && random.is(.4)) {
      hair.laid = true;
    }
    if (hairStyle === "long") {
      hair.wave = random.near(0, .9);
    }
    if (theme.pin && random.is(.5)) {
      hair.pin = theme.pin;
    }
    look.hair = hair;
    const facialHairChoices = lineIntensity > .5 ? ["full_beard", "beard", "mustache", "goatee", "muttonchops"] : ["stubble", "stubble", "goatee", "mustache", "beard", "chinstrap"];
    look.facialHair = hasChestProfile || body.head > 1.05 || !random.is(body.bulk > .6 || lineIntensity ? .7 : .45) ? "none" : random.any(facialHairChoices);
  },
  top(random, player) {
    const {
      trade: theme,
      palette: [baseColor, trimColor, accentColor,, lightColor]
    } = random;
    const topType = random.early(theme.tops);
    const cut = structuredClone(cutTemplates[random.any(theme.cuts)]);
    const allowedCutFields = cutFields[topType];
    const canTuck = allowedCutFields.includes("tuck");
    for (const item of Object.keys(cut)) {
      if (!allowedCutFields.includes(item)) {
        delete cut[item];
      }
    }
    setOptionalField(cut, "vee", allowedCutFields.includes("vee") && random.is(.25));
    setOptionalField(cut, "worn", canTuck && random.is(.25 * theme.used));
    player.look.top = {
      type: topType,
      base: baseColor,
      trim: trimColor,
      accent: accentColor,
      pattern: !canTuck && random.is(.6) ? "solid" : random.early(theme.patterns),
      under: random.is(.6) ? lightColor : trimColor,
      number: random.is(.12) ? `0${randomIndex(random, 10)}` : String(randomIndex(random, 100)),
      cut,
      ...(canTuck && random.is(.5) ? {
        text: theme.word
      } : {})
    };
  },
  bottom(random, player) {
    const {
      trade: theme,
      palette: [baseColor, trimColor, accentColor, bottomColor]
    } = random;
    const bottomType = random.early(theme.bottoms);
    const matchTopColors = random.is(.3);
    const isLongPants = bottomType === "track_pants" || bottomType === "joggers";
    const wear = bottomType === "track_pants" ? structuredClone(random.any(trackFasteners).v) : {};
    setOptionalField(wear, "tug", !isLongPants && random.is(.3) && structuredClone(random.any(hemLiftChoices.slice(1)).v));
    setOptionalField(wear, "lace", random.is(.4) && structuredClone(random.any(cordChoices.slice(1)).v));
    if (bottomType === "cargo_shorts" && random.is(.3)) {
      wear.flap = random.is(.5) ? 0 : 1;
    }
    if (["track_pants", "shorts", "short_shorts"].includes(bottomType) && random.is(.3)) {
      wear.satin = true;
    }
    player.look.bottom = {
      type: bottomType,
      base: matchTopColors ? baseColor : bottomColor,
      trim: matchTopColors ? trimColor : accentColor,
      accent: matchTopColors ? accentColor : baseColor,
      pattern: random.is(.45) ? "sides" : random.is(.6) ? "solid" : random.any(theme.patterns),
      under: matchTopColors ? bottomColor : accentColor,
      wear
    };
  },
  shoes(random, player) {
    const {
      trade: {
        shoes: shoeChoices,
        used: wearFactor
      },
      palette: [baseColor, trimColor, accentColor, bottomColor, lightColor]
    } = random;
    const shoeType = random.early(shoeChoices);
    const upperColor = random.any([lightColor, lightColor, bottomColor, accentColor, baseColor]);
    player.look.shoes = {
      type: shoeType,
      base: upperColor,
      sole: upperColor === lightColor && random.is(.4) ? accentColor : lightColor,
      accent: upperColor === accentColor ? trimColor : accentColor,
      sock: random.is(.65) ? lightColor : random.is(.5) ? baseColor : accentColor,
      sockH: random.near(.1, lowShoes.has(shoeType) ? .7 : .95),
      model: randomIndex(random, shoeModelCounts[shoeType]),
      slouch: random.is(.35) ? 0 : random.near(.2, 1),
      ...(random.is(.3) ? {
        lace2: upperColor === baseColor ? trimColor : baseColor
      } : {}),
      ...(random.is(.14 * wearFactor) ? {
        patch: accentColor
      } : {}),
      ...(random.is(.12 * wearFactor) ? {
        tape: chalkWhite
      } : {}),
      ...(random.is(.25) ? {
        loose: 1 + randomIndex(random, 2)
      } : {}),
      ...(wearFactor > .55 ? {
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
      trade: theme,
      palette: [baseColor, trimColor, accentColor, bottomColor, lightColor]
    } = random;
    const isWearingLongPants = look.bottom.type === "joggers" || look.bottom.type === "track_pants";
    const usedSlotIds = new Set();
    look.acc = [];
    for (const [type, item, ...item2] of theme.acc) {
      const {
        id
      } = accessorySlots.find(item3 => item3.items.includes(type));
      if (usedSlotIds.has(id) || look.acc.length > 4 || !random.is(item * 1.25) || isWearingLongPants && /knee|leg/.test(type) || type === "flower" && (!hasChest(player) || shavedStyles.has(look.hair.style)) || id === "head" && (look.hair.pin || look.hair.style === "flattop")) {
        continue;
      }
      usedSlotIds.add(id);
      const color = /chain|earrings|pendant|watch/.test(type) ? random.any([goldMetal, silverMetal]) : /tattoo/.test(type) ? charcoal : /tape/.test(type) ? random.is(.7) ? chalkWhite : accentColor : /glasses|shades/.test(type) ? random.is(.5) ? bottomColor : accentColor : type === "towel" ? lightColor : random.is(.6) ? accentColor : baseColor;
      const event = {
        type,
        color,
        color2: color === trimColor ? accentColor : trimColor
      };
      if (item2.length > 1 || item2.length && random.is(.6)) {
        event.kind = random.any(item2);
      }
      if (/tape|towel/.test(type) && random.is(.5)) {
        event.text = random.any(type === "towel" ? ["SECONDS", "SHOWER", "MINE", "DRY"] : ["FLY!", "JUMP", "UP", "BOOM", "NOPE", "GO", "AGAIN"]);
      }
      look.acc.push(event);
    }
    setOptionalField(look, "carry", !hasAccessory(look, "apron", "tool_belt", "waist_shirt") && random.is(.6) && random.any(theme.carry));
    setOptionalField(look, "pinned", !hasAccessory(look, "towel", "scarf", "pendant", "chain_heavy") && random.is(.4) && theme.pinned);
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
      nicks: themeNicknames,
      from: originText,
      quote,
      bio
    } = random.trade;
    const filterUnusedNicknames = value => value.filter(item => customs.every(item2 => item2.nick !== item));
    const availableThemeNicknames = filterUnusedNicknames(themeNicknames);
    Object.assign(player, {
      crew: random.any(crewChoices).v,
      nick: random.any(availableThemeNicknames.length ? availableThemeNicknames : filterUnusedNicknames(characterThemes.flatMap(value => value.nicks))),
      name: `${random.any(firstNames[hasChest(player) ? 1 : 0])} ${random.any(familyNames)}`,
      from: originText,
      quote,
      bio
    });
  }
};
const creatorSeed = () => Math.floor(Math.random() * 2 ** 32);
// Build a new athlete with the supplied ID and one seed, rolling Skills before Body so position guides height and finishing with a nickname unused by saved customs.
function rollAthlete(id, customs, seed = creatorSeed()) {
  const draft = createCustomAthlete(id);
  const random = new CreatorRandom(seed);
  for (const item of ["skills", "body", "skin", "face", "hair", "top", "bottom", "shoes", "extras", "moves", "name"]) {
    sectionRollers[item](random, draft, customs);
  }
  return draft;
}
// Deep-clone the draft and run one section’s roller, keeping the current top’s base, trim and accent as the first three palette colors unless rolling Top.
function rollSection(player, section, customs, seed = creatorSeed()) {
  const nextDraft = structuredClone(player);
  const random = new CreatorRandom(seed);
  const {
    base: topBase,
    trim: topTrim,
    accent: topAccent
  } = nextDraft.look.top;
  if (section !== "top") {
    random.palette = [topBase, topTrim, topAccent, random.any([charcoal, "#15141c", "#363a63", "#fbe9cc"]), "#fdf8f2"];
  }
  sectionRollers[section](random, nextDraft, customs);
  return nextDraft;
}
// Pick a random nickname from the combined nickname lists after filtering to the name prompt's length limit.
const suggestPlayerName = maxLength => new CreatorRandom(creatorSeed()).any(characterThemes.flatMap(value => value.nicks).filter(values => values.length <= maxLength));

export { rollAthlete, rollSection, suggestPlayerName }
