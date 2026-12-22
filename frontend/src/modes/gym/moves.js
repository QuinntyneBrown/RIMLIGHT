// Moves guide and gym selectors. See issues 105.

import { tuningDunk } from '../../match/attributes.js'
import { teamSpecials } from '../../catalog/lookups.js'
import { alleyOops, dunks, jumpShots, layups, passes, tricks } from '../../catalog/moves.js'

const directionDescriptions = {
  toward: "At the rim",
  side: "To the side",
  away: "Away from the rim",
  none: "Nothing held",
  mate: "At a teammate",
  any: "Any direction"
};
const triggerDescriptions = {
  tap: "Tap",
  hold: "Hold",
  release: "Hold, then let go"
};
// Return a page or move hint for the active device kind only when the hint exists and any required input code is still bound to its action.
function deviceInstruction(move, device, bindings) {
  const instruction = move.on?.[device];
  if (instruction) {
    if (instruction.while && !bindings[device][instruction.while[0]]?.includes(instruction.while[1])) {
      return null;
    }
    return instruction.text;
  }
  return null;
}
// Show the Tricks page note and the Hesitation tip for gamepads only while PadFlick is bound to the trick action.
const flickInput = ["trick", "PadFlick"];
// Group actions, timing, directions and tips into nine ordered pages, reading the dunk threshold from tuning and adding one row per team special.
const guidePages = [{
  id: "feet",
  title: "Getting around",
  when: "Any time",
  notes: ["Nothing is out of bounds. The fence gives the ball back."],
  moves: [{
    id: "run",
    name: "Run",
    actions: ["move"],
    touch: "hold",
    basic: true,
    tip: "You go where you push. Up is away from you, down is towards you.",
    on: {
      pad: {
        text: "Push it halfway to walk."
      }
    }
  }, {
    id: "turbo",
    name: "Turbo",
    actions: [["move", "turbo"]],
    touch: "hold",
    basic: true,
    tip: "Half as fast again while the light at your feet lasts. Let go and it fills up quickly."
  }, {
    id: "shield",
    name: "Shield",
    actions: [["move", "stance"]],
    touch: "hold",
    tip: "With the ball: your back to them. Slow, but hard to steal from."
  }]
}, {
  id: "shoot",
  title: "Shooting",
  when: "With the ball",
  notes: ["Inside the arc counts one, outside it two."],
  moves: [{
    id: "jumper",
    name: "Jumper",
    actions: ["shoot"],
    touch: "release",
    basic: true,
    makes: ["shot:jumper"],
    tip: "Hold to leave the floor, let go at the top. The meter beside you shows the moment."
  }, {
    id: "fade",
    name: "Fadeaway",
    actions: [["move", "shoot"]],
    way: "away",
    touch: "release",
    makes: ["shot:fade"],
    tip: "Falling away from the rim: harder to make, much harder to reach."
  }, {
    id: "floater",
    name: "Floater",
    actions: [["move", "shoot"]],
    way: "toward",
    touch: "release",
    makes: ["shot:floater"],
    tip: "On the run, a step too far out for a layup. Drops in over tall arms."
  }, {
    id: "hook",
    name: "Sky Hook",
    actions: [["stance", "shoot"]],
    touch: "release",
    makes: ["shot:hook"],
    tip: "Close in. Shield first, then over the shoulder. Bigs need no shield."
  }, {
    id: "fake",
    name: "Pump fake",
    actions: ["shoot"],
    or: ["fake"],
    touch: "tap",
    basic: true,
    tip: "Just a tap: they jump, you stay. Then hold it and go up while they come down."
  }]
}, {
  id: "rim",
  title: "At the rim",
  when: "With the ball, on the move",
  notes: ["Close to the rim the shot turns into the finish that fits.", "Turbo and shoot take you all the way in, held or tapped. Let go of turbo to pull up.", `Rated under ${tuningDunk.earned} at dunking? Then it is a layup, unless he is hot or the lights are out.`],
  moves: [{
    id: "layup",
    name: "Layup",
    actions: [["move", "shoot"]],
    way: "toward",
    touch: "tap",
    makes: ["layup:finger", "layup:scoop"],
    tip: "Keep running and press it close in. No timing needed."
  }, {
    id: "reverse",
    name: "Reverse Layup",
    actions: [["move", "shoot"]],
    way: "toward",
    touch: "tap",
    makes: ["layup:reverse"],
    tip: "Come along the baseline and it goes up on the other side of the rim."
  }, {
    id: "euro",
    name: "Two-Step",
    actions: [["move", "shoot"]],
    way: "side",
    touch: "tap",
    makes: ["layup:euro"],
    tip: "Somebody in the way? Push to one side as you press and step around them."
  }, {
    id: "dunk",
    name: "Dunk",
    actions: [["move", "turbo", "shoot"]],
    way: "toward",
    touch: "release",
    basic: true,
    makes: ["dunk:slam", "dunk:hammer", "dunk:tomahawk", "dunk:reverse", "dunk:pump", "dunk:windmill", "dunk:turn", "dunk:cradle", "dunk:sidedoor", "dunk:underpass", "dunk:glass", "dunk:cyclone", "dunk:scorpion"],
    tip: "Beat your man or bring a run-up, else it is a layup. Hold to show off, let go before the rim."
  }, {
    id: "slam",
    name: "Quick slam",
    actions: [["move", "turbo", "shoot"]],
    way: "toward",
    touch: "tap",
    makes: ["dunk:slam", "dunk:hammer"],
    tip: "Just a tap: down before anybody is up there to stop it."
  }, {
    id: "style",
    name: "Pick your dunk",
    actions: [["move", "turbo", "shoot"]],
    way: "any",
    touch: "release",
    makes: ["dunk:reverse", "dunk:sidedoor", "dunk:turn", "dunk:scorpion", "dunk:cyclone"],
    tip: "As you take off, pull away from the rim for a reverse, to the side for a spin."
  }]
}, {
  id: "pass",
  title: "Passing",
  when: "With the ball",
  notes: ["A basket right after your pass loads the tube too."],
  moves: [{
    id: "pass",
    name: "Pass",
    actions: ["pass"],
    way: "mate",
    touch: "tap",
    basic: true,
    makes: ["pass:chest", "pass:bounce", "pass:over", "pass:shovel"],
    tip: "To the teammate you point at. The one it would reach is marked.",
    on: {
      kbm: {
        text: "Move the mouse and the cursor points. Leave it alone and the way you run does."
      },
      kb2: {
        text: "Point the way you would run. Point nowhere and the open one gets it."
      },
      pad: {
        text: "Point with the stick you run with. Let it rest and the open one gets it."
      }
    }
  }, {
    id: "flashy",
    name: "Flashy pass",
    actions: [["turbo", "pass"]],
    way: "mate",
    touch: "tap",
    makes: ["pass:back", "pass:nolook", "pass:elbow"],
    tip: "Behind the back, no look, off the elbow. Loads the tube, lands less exactly."
  }, {
    id: "direct",
    name: "Straight to one",
    actions: ["mate1"],
    or: ["mate2"],
    touch: "tap",
    tip: "The same button for the same teammate all game. No pointing."
  }, {
    id: "lob",
    name: "Lob",
    actions: ["lob"],
    touch: "tap",
    basic: true,
    makes: ["pass:lob", "oop:oop_one", "oop:oop_two", "oop:oop_rev", "oop:oop_mill"],
    tip: "A live ring around a teammate? Throw it up. They finish it by themselves."
  }]
}, {
  id: "tricks",
  title: "Tricks",
  when: "With the ball",
  notes: ["Directions count from the rim you attack.", "Turbo turns each one into the big version. That costs breath.", "Close to somebody who leans or lunges, a trick can sit them down."],
  on: {
    kbm: {
      text: "The movement keys give the direction, never the cursor."
    },
    pad: {
      text: "Or flick the other stick: one flick, one trick, that way.",
      while: flickInput
    }
  },
  moves: [{
    id: "cross",
    name: "Crossover",
    actions: [["move", "trick"]],
    way: "side",
    touch: "tap",
    basic: true,
    makes: ["trick:cross", "trick:legs", "trick:back"],
    tip: "Press it again and it changes: across, through the legs, behind the back."
  }, {
    id: "inout",
    name: "In and Out",
    actions: [["move", "trick"]],
    way: "toward",
    touch: "tap",
    makes: ["trick:inout"],
    tip: "Shows them one side and goes straight on."
  }, {
    id: "stepback",
    name: "Step Back",
    actions: [["move", "trick"]],
    way: "away",
    touch: "tap",
    makes: ["trick:stepback"],
    tip: "A step of room when they crowd you. Shoot right out of it."
  }, {
    id: "hesi",
    name: "Hesitation",
    actions: ["trick"],
    way: "none",
    touch: "tap",
    makes: ["trick:hesi"],
    tip: "A stutter. They stop, you do not.",
    on: {
      pad: {
        text: "Only on the button. A flick always has a direction.",
        while: flickInput
      }
    }
  }, {
    id: "spin",
    name: "Spin Cycle",
    actions: [["move", "turbo", "trick"]],
    way: "side",
    touch: "tap",
    makes: ["trick:spin"],
    tip: "A full turn past their shoulder, the ball on the far side."
  }, {
    id: "double",
    name: "Double Cross",
    actions: [["move", "turbo", "trick"], ["move", "turbo", "trick"]],
    way: "side",
    touch: "tap",
    makes: ["trick:double"],
    tip: "The same press once more after the spin."
  }, {
    id: "keyhole",
    name: "Keyhole",
    actions: [["move", "turbo", "trick"]],
    way: "toward",
    touch: "tap",
    makes: ["trick:keyhole"],
    tip: "Through the legs of whoever stands right in front of you."
  }, {
    id: "orbit",
    name: "Orbit",
    actions: [["move", "turbo", "trick"]],
    way: "toward",
    touch: "tap",
    makes: ["trick:orbit"],
    tip: "The same press with nobody in front. A lap of the ball, no step lost."
  }, {
    id: "snatch",
    name: "Snatch Back",
    actions: [["move", "turbo", "trick"]],
    way: "away",
    touch: "tap",
    makes: ["trick:snatch"],
    tip: "Drive at them, then rip it back. More room than a step back gives."
  }, {
    id: "chain",
    name: "Chain",
    actions: [["move", "trick"], ["move", "trick"], ["move", "trick"]],
    way: "any",
    touch: "tap",
    tip: "As long as you have the ball, every new one pays more. The same twice pays half."
  }, {
    id: "signature",
    name: "Signature",
    actions: [["move", "trick"], ["move", "trick"], ["turbo", "trick"]],
    way: "none",
    touch: "tap",
    makes: ["trick:leash", "trick:rainbow", "trick:halo", "trick:roulette", "trick:pendulum", "trick:shoulders"],
    tip: "Two different ones, then this without a direction. Everybody has their own."
  }]
}, {
  id: "mate",
  title: "Without the ball",
  when: "A teammate has it",
  notes: ["If you are alone on your crew, you become whoever gets the ball."],
  moves: [{
    id: "call",
    name: "Call for it",
    actions: ["pass"],
    touch: "tap",
    tip: "Hands up. For a moment they look for you first."
  }, {
    id: "cut",
    name: "Cut for the lob",
    actions: [["move", "lob"]],
    way: "toward",
    touch: "tap",
    tip: "Run at the rim and ask. Once it is in the air, the jump is automatic."
  }, {
    id: "spotup",
    name: "Catch and shoot",
    actions: ["shoot"],
    touch: "release",
    tip: "Press while the pass is on its way and it starts with the catch. Tricks too."
  }]
}, {
  id: "defence",
  title: "Defense",
  when: "They have it, or nobody does",
  notes: ["Go up late against a dunk and you are on the poster."],
  moves: [{
    id: "stance",
    name: "Stance",
    actions: [["move", "stance"]],
    touch: "hold",
    basic: true,
    tip: "Low and square to the ball. Slower, but hard to shake and hard to shoot over."
  }, {
    id: "steal",
    name: "Steal",
    actions: ["trick"],
    touch: "tap",
    basic: true,
    tip: "One quick reach from the side the ball is on. Miss, and you are off balance with tired arms."
  }, {
    id: "block",
    name: "Block",
    actions: ["shoot"],
    touch: "tap",
    basic: true,
    tip: "Go up with the shooter. Once it is on its way down it is too late."
  }, {
    id: "shove",
    name: "Shove",
    actions: ["lob"],
    touch: "tap",
    tip: "Legal here, and best on somebody lighter. Miss, and you stumble."
  }, {
    id: "switch",
    name: "Switch",
    actions: ["pass"],
    touch: "tap",
    basic: true,
    tip: "You become whoever can still get in their way. With a friend: the one nobody plays.",
    on: {
      kbm: {
        text: "With the mouse: the one you point at."
      }
    }
  }, {
    id: "switchTo",
    name: "Switch to one",
    actions: ["mate1"],
    or: ["mate2"],
    touch: "tap",
    tip: "You become the first or the second teammate, wherever they are."
  }, {
    id: "rebound",
    name: "Rebound",
    actions: ["shoot"],
    touch: "tap",
    tip: "The mark on the floor is where it lands. Be up there before it is."
  }, {
    id: "dive",
    name: "Dive",
    actions: ["trick"],
    touch: "tap",
    tip: "At a loose ball on the floor, a step or two away."
  }]
}, {
  id: "lights",
  title: "Specials",
  when: "When a tube is full",
  notes: ["Tricks in front of somebody make it flicker. Score to keep it. Lose the ball and they get some.", "Dunks, lobs, blocks, steals, deep shots, clean pull-ups and shots off a pass fill it at once.", "Behind on the board? Yours fills faster."],
  moves: [{
    id: "lights",
    name: "Fire special",
    actions: ["lights"],
    touch: "tap",
    basic: true,
    tip: "While your crew has the ball. A steal, a block or a picked-off pass by the others ends it early."
  }, {
    id: "next",
    name: "Pick another one",
    actions: ["next"],
    touch: "tap",
    basic: true,
    tip: "There are five. Any time: the sign under your tube says which one is loaded."
  }, ...teamSpecials.map(record => ({
    id: `special-${record.id}`,
    name: record.name,
    actions: ["lights"],
    touch: "tap",
    tip: record.what
  })), {
    id: "dark",
    name: "Downtown dunk",
    actions: [["move", "turbo", "shoot"]],
    way: "toward",
    touch: "hold",
    makes: ["dunk:comet", "dunk:breaker", "dunk:stairwell", "dunk:eclipse", "dunk:meteor"],
    tip: "With LIGHTS OUT or BIG AIR you take off from far out. Hold on: five dunks only exist up there."
  }, {
    id: "moonshot",
    name: "Moonshot",
    actions: ["shoot"],
    touch: "release",
    makes: ["shot:sky"],
    tip: "From outside with LIGHTS OUT or HEAT WAVE, or whenever it could end the game. You stay up there."
  }, {
    id: "snap",
    name: "Pull their plug",
    actions: ["trick"],
    or: ["shoot"],
    touch: "tap",
    tip: "Steal, block or pick off a pass and their special is over. A quarter tube for you."
  }]
}, {
  id: "game",
  title: "Around the game",
  when: "In between",
  notes: [],
  moves: [{
    id: "skip",
    name: "Skip",
    actions: ["shoot"],
    touch: "tap",
    tip: "The intro, once everybody who plays has pressed it. A replay goes with one press."
  }, {
    id: "tipoff",
    name: "Tip-off",
    actions: ["shoot"],
    touch: "tap",
    tip: "Go up just before the toss is at its highest."
  }, {
    id: "inbound",
    name: "Inbound",
    actions: ["pass"],
    touch: "tap",
    tip: "Asks for the ball or throws it in. Do nothing and it comes a moment later."
  }, {
    id: "emote",
    name: "Emote",
    actions: ["emote"],
    touch: "tap",
    tip: "Whenever you are without the ball. Again for another one. Running off ends it."
  }, {
    id: "camera",
    name: "Camera",
    actions: ["camera"],
    touch: "tap",
    tip: "Five views, one after the other. How far away they are is in the settings."
  }, {
    id: "stats",
    name: "Box score",
    actions: ["stats"],
    touch: "hold",
    tip: "Who did what, for as long as you hold it."
  }, {
    id: "pause",
    name: "Pause",
    actions: ["pause"],
    touch: "tap",
    tip: "Everything stops. Online it goes on without you."
  }]
}];
// Resolve IDs within one of six move families so references such as layup:reverse and dunk:reverse use separate catalogs.
const moveCatalogs = {
  trick: tricks,
  shot: jumpShots,
  layup: layups,
  dunk: dunks,
  oop: alleyOops,
  pass: passes
};
// Split a guide reference at the colon and return the catalog name or an empty string for an unknown ID within that family.
const guideMoveName = reference => {
  const [family, moveId] = reference.split(":");
  return moveCatalogs[family].find(record => record.id === moveId)?.name ?? "";
};

export { deviceInstruction, directionDescriptions, guideMoveName, guidePages, triggerDescriptions }
