// Appearance presets, editor options, randomization and identities. See issues 103, 104.

const layeredTops = new Set(["tank_over_tee", "vest", "overalls"]);
const commonCutFields = ["worn", "wide", "long", "vee", "hem", "tail", "tuck"];
const cutFields = {
  tank: [...commonCutFields, "hole"],
  cutoff: [...commonCutFields, "hole"],
  tee: [...commonCutFields, "arm", "rolled", "seam"],
  longsleeve: [...commonCutFields, "arm", "seam"],
  tank_over_tee: [...commonCutFields, "hole", "arm", "rolled"],
  crop: ["worn", "wide", "long", "vee", "arm", "rolled", "seam"],
  hoodie: ["worn", "wide", "long", "arm", "seam"],
  hoodie_sl: ["worn", "wide", "long", "hole"],
  track_jacket: ["wide", "long", "arm", "seam"],
  vest: ["long", "hole", "arm", "rolled"],
  overalls: ["arm", "rolled"]
};
const longSleeveTops = new Set(["longsleeve", "hoodie", "track_jacket"]);
const shavedStyles = new Set(["buzz", "fade", "flattop", "undercut", "mohawk", "frohawk"]);
const beadedStyles = new Set(["twists", "locs_long", "locs_up", "braids_long", "cornrows"]);
const tiedStyles = new Set(["puffs", "ponytail", "high_pony", "bun", "topknot", "locs_up"]);
const edgeStyles = new Set([...tiedStyles, "space_buns", "cornrows", "braids_long"]);
const lowShoes = new Set(["low", "runner"]);
const shoeModelNames = {
  high: ["Armor", "Stairs", "Cage"],
  mid: ["Comb", "Saddle"],
  low: ["Cup", "Swell"],
  runner: ["Lift-off", "Ridge"],
  boot: ["Yard", "Mesa"]
};
const moleChoices = [{
  label: "None",
  v: []
}, {
  label: "Over the lip",
  v: [[1.95, 6.45, .15]]
}, {
  label: "By the mouth",
  v: [[-2.5, 5.95, .13]]
}, {
  label: "Left cheek",
  v: [[4.2, 9.4, .15]]
}, {
  label: "Right cheek",
  v: [[-4.3, 9, .16]]
}, {
  label: "Below an eye",
  v: [[2.5, 9.45, .12]]
}, {
  label: "On the jaw",
  v: [[-3.7, 7.6, .12]]
}, {
  label: "Two",
  v: [[-4.6, 9.3, .2], [3.3, 8.4, .14]]
}, {
  label: "Three",
  v: [[-3.1, 9.2, .12], [-4.4, 7.7, .16], [2.9, 6.6, .12]]
}];
const bodyMarks = [{
  label: "None",
  v: undefined
}, {
  label: "Bandage, knee",
  v: [{
    on: "leg_l",
    kind: "plaster",
    u: .27,
    s: 1.02,
    a: .35
  }]
}, {
  label: "Bandage, shin",
  v: [{
    on: "leg_r",
    kind: "plaster",
    u: .3,
    s: 1.34,
    a: -.5
  }]
}, {
  label: "Bandage, arm",
  v: [{
    on: "arm_l",
    kind: "plaster",
    u: .45,
    s: 1.4,
    a: -.3
  }]
}, {
  label: "Three bandages",
  v: [{
    on: "leg_l",
    kind: "plaster",
    u: .27,
    s: 1.02,
    a: .35
  }, {
    on: "leg_r",
    kind: "plaster",
    u: .3,
    s: 1.34,
    a: -.5
  }, {
    on: "arm_l",
    kind: "plaster",
    u: .45,
    s: 1.4,
    a: -.3
  }]
}, {
  label: "Scar, knee",
  v: [{
    on: "leg_r",
    kind: "scar",
    u: .22,
    s: 1,
    a: -.1,
    len: .06
  }]
}, {
  label: "Scar, forearm",
  v: [{
    on: "arm_l",
    kind: "scar",
    u: .42,
    s: 1.34,
    a: .2,
    len: .055
  }]
}, {
  label: "Scar, upper arm",
  v: [{
    on: "arm_r",
    kind: "scar",
    u: .42,
    s: .62,
    a: .35,
    len: .055
  }]
}];
const beadChoices = [{
  label: "None",
  v: undefined
}, {
  label: "A few beads",
  v: {
    every: 6
  }
}, {
  label: "Beads",
  v: {
    every: 4
  }
}, {
  label: "Many beads",
  v: {
    every: 2
  }
}, {
  label: "A few cuffs",
  v: {
    metal: true,
    every: 6
  }
}, {
  label: "Cuffs",
  v: {
    metal: true,
    every: 4
  }
}, {
  label: "Many cuffs",
  v: {
    metal: true,
    every: 2
  }
}];
const tuckChoices = [{
  label: "No",
  v: undefined
}, {
  label: "All round",
  v: true
}, {
  label: "In front",
  v: [.25, .27]
}, {
  label: "On the left",
  v: [1.2, .35]
}, {
  label: "On the right",
  v: [-1.2, .35]
}];
const cordChoices = [{
  label: "As usual",
  v: undefined
}, {
  label: "Tied",
  v: "bow"
}, {
  label: "Long",
  v: [.092, .084]
}, {
  label: "One long end",
  v: [.1, .05]
}];
const hemLiftChoices = [{
  label: "As it falls",
  v: undefined
}, {
  label: "Left, a bit",
  v: [0, .013]
}, {
  label: "Left",
  v: [0, .023]
}, {
  label: "Right, a bit",
  v: [1, .013]
}, {
  label: "Right",
  v: [1, .023]
}];
const trackFasteners = [{
  label: "Zips",
  v: {}
}, {
  label: "Zips, open",
  v: {
    open: [.05, .05]
  }
}, {
  label: "Snaps",
  v: {
    snaps: true
  }
}, {
  label: "Snaps, open",
  v: {
    snaps: true,
    open: [.09, .09]
  }
}, {
  label: "Snaps, one open",
  v: {
    snaps: true,
    open: [.14, .02]
  }
}];

export { beadChoices, beadedStyles, bodyMarks, cordChoices, cutFields, edgeStyles, hemLiftChoices, layeredTops, longSleeveTops, lowShoes, moleChoices, shavedStyles, shoeModelNames, tiedStyles, trackFasteners, tuckChoices }
