// What each gamepad control does, read from the current bindings. See issue 133.

import { bindingActions, chordParts, directionActions, flickBinding, stickRoles } from '../../input/bindings.js'

// `ball` and `off` describe the same button with and without the ball. `any` applies to both.
const actionLessons = {
  move: {
    title: "Move",
    ball: "Run where you push. Halfway is a walk.",
    off: "Stay between them and the rim."
  },
  flick: {
    title: "Flick a trick",
    ball: "One quick flick, one trick, that way. The button works too.",
    off: "A flick reaches for the steal."
  },
  turbo: {
    title: "Turbo",
    ball: "Hold to run faster while the light at your feet lasts. Add Shoot on the way to the rim to dunk.",
    off: "Hold to catch up. Let go and it fills again."
  },
  shoot: {
    title: "Shoot",
    also: "Block",
    ball: "Hold to rise, let go at the top. Just a tap is a pump fake.",
    off: "Go up with the shooter to block. Jump for the rebound."
  },
  pass: {
    title: "Pass",
    also: "Switch",
    ball: "Push at a teammate and tap.",
    off: "Switch to another defender. If a teammate has the ball, call for it."
  },
  trick: {
    title: "Trick",
    also: "Steal",
    ball: "Push a way and tap. Different tricks in a row pay more.",
    off: "Reach for the steal, or dive at a loose ball."
  },
  lob: {
    title: "Lob",
    also: "Shove",
    ball: "A ring around a teammate? Throw it up. They finish it.",
    off: "Shove them. Best on somebody lighter."
  },
  stance: {
    title: "Shield",
    also: "Stance",
    ball: "Hold to turn your back and protect the ball.",
    off: "Hold to get low and stay in front."
  },
  lights: {
    title: "Special",
    any: "When your tube is full and your crew has the ball, fire the special you picked."
  },
  next: {
    title: "Next special",
    any: "There are five. Pick the one your tube will fire."
  },
  mate1: {
    title: "Teammate one",
    ball: "Pass straight to them. No pointing.",
    off: "Become them, wherever they are."
  },
  mate2: {
    title: "Teammate two",
    ball: "Pass straight to them. No pointing.",
    off: "Become them, wherever they are."
  },
  fake: {
    title: "Pump fake",
    ball: "They jump, you stay. Go up while they come down.",
    off: "Nothing without the ball."
  },
  emote: {
    title: "Show off",
    any: "Whenever you are without the ball. Again for another one."
  },
  camera: {
    title: "Camera",
    any: "Five views, one after the other."
  },
  stats: {
    title: "Box score",
    any: "Hold it to see who did what."
  },
  pause: {
    title: "Pause",
    any: "Everything stops. Online it goes on without you."
  }
};
const unassigned = {
  title: "Nothing yet",
  any: "Give it a job in Settings, under Controls."
};
// The game never binds these two by default. The browser may not report them either.
const systemLessons = {
  Pad16: {
    title: "Home",
    any: "This one belongs to the controller. Hold it to turn the pad on."
  },
  Pad17: {
    title: "Share",
    any: "This one belongs to your computer. The game leaves it alone."
  }
};
const menuLessons = {
  Pad0: "Select",
  Pad1: "Back",
  Pad4: "Page before",
  Pad5: "Next page",
  Pad9: "Start, when everybody is in",
  Pad12: "Up",
  Pad13: "Down",
  Pad14: "Left",
  Pad15: "Right",
  LS: "Move around"
};
// Practice every control the default layout uses, from the ones a new player needs first.
const practiceParts = ["LS", "Pad2", "Pad0", "Pad1", "Pad7", "Pad3", "Pad6", "RS", "Pad11", "Pad5", "Pad4", "Pad14", "Pad15", "Pad12", "Pad13", "Pad8", "Pad9"];

// Describe the job of a button (Pad0–Pad19) or a whole stick (LS or RS) under the given pad bindings.
function lessonFor(part, pad, glyphs) {
  // Switch pads confirm on the button at the right, which the game reads as Pad1.
  const menuPart = glyphs === "switch" && (part === "Pad0" || part === "Pad1") ? part === "Pad0" ? "Pad1" : "Pad0" : part;
  const inMenus = menuLessons[menuPart];
  return {
    ...jobOf(part, pad),
    menu: inMenus
  };
}
function jobOf(part, pad) {
  if (part === "LS" || part === "RS") {
    const { move, aim } = stickRoles(pad);
    if (part[0] === move) {
      return actionLessons.move;
    }
    return part[0] === aim && pad.trick.includes(flickBinding) ? actionLessons.flick : unassigned;
  }
  const action = bindingActions.find(item => pad[item].some(code => chordParts(code).includes(part)));
  if (action) {
    return directionActions.includes(action) ? actionLessons.move : actionLessons[action];
  }
  return systemLessons[part] ?? unassigned;
}

export { lessonFor, practiceParts }
