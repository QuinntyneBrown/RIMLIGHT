// Moves guide and gym selectors. See issues 105.

import { tuningDunk } from '../match/attributes.js'
import { teamSpecials } from '../catalog/lookups.js'
import { alleyOops, dunks, jumpShots, layups, passes, tricks } from '../catalog/moves.js'
import { MenuFocusLayer, focusHelper10, focusHelper11, useGameApp, useGameUiContext, useMenuViewport } from './navigation/focus.js'
import { jsx } from 'preact/jsx-runtime'
import { moveGlyph } from './hud/glyphs.js'
import { InputGlyph, MenuButton } from './shared/controls.js'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { cycleSelection } from './shared/tabs.js'
import { MenuSlab } from './shared.js'
import { classNames, cssVariables } from './shared/styles.js'
import { FittedMenuText, loadingHelper1 } from './loading.js'
import { Fragment } from 'preact'
import { launchPractice, practiceTeams } from '../modes/gym/practice.js'
import { lessonHelper2, lessonTable5 } from '../gym/lesson.js'
import { SideSelection } from '../modes/pickup/seats.js'
import { WordMenu } from './shared/words.js'
import { athleteAccent } from './shared/ratings.js'
import { AthletePortrait } from './shared/athletes.js'
import { OptionRow } from './shared/options.js'
import { AthletePicker } from './shared/picker.js'

const gymSettings1 = {
  toward: "At the rim",
  side: "To the side",
  away: "Away from the rim",
  none: "Nothing held",
  mate: "At a teammate",
  any: "Any direction"
};
const gymSettings2 = {
  tap: "Tap",
  hold: "Hold",
  release: "Hold, then let go"
};
function gymHelper1(x, y, z) {
  const value = x.on?.[y];
  if (value) {
    if (value.while && !z[y][value.while[0]]?.includes(value.while[1])) {
      return null;
    }
    return value.text;
  }
  return null;
}
const gymTable1 = ["trick", "PadFlick"];
const gymTable2 = [{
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
      while: gymTable1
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
        while: gymTable1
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
const gymSettings3 = {
  trick: tricks,
  shot: jumpShots,
  layup: layups,
  dunk: dunks,
  oop: alleyOops,
  pass: passes
};
const gymHelper2 = value => {
  const [value2, value3] = value.split(":");
  return gymSettings3[value2].find(record => record.id === value3)?.name ?? "";
};
let gymValue1 = gymTable2[0].id;
const gymHelper3 = values => values.length < 2 ? "" : values.every(item => String(item) === String(values[0])) ? `x${values.length}` : "last";
function gymHelper4(value) {
  const value2 = useGameApp();
  const apply = value3 => value3 === "move" ? jsx("span", {
    class: "m-glyph",
    dangerouslySetInnerHTML: {
      __html: moveGlyph(value2)
    }
  }, value3) : jsx(InputGlyph, {
    a: value3
  }, value3);
  return jsx("span", {
    class: "moves-press",
    children: value.press.map((item, index) => jsx("span", {
      children: (typeof item == "string" ? [item] : [...item]).map((item2, index2) => [index2 > 0 && jsx("i", {
        children: "+"
      }, `p${index2}`), apply(item2)])
    }, index))
  });
}
function gymHelper5(value) {
  const value2 = useGameApp();
  const {
    compact
  } = useMenuViewport();
  focusHelper10();
  const [value3, setValue] = useState(gymValue1);
  const value4 = gymTable2.find(record => record.id === value3);
  const [value5, onFocus] = useState(value4.moves[0].id);
  const entry = value4.moves.find(record => record.id === value5) ?? value4.moves[0];
  const ref = useRef(null);
  const {
    kind
  } = value2.input.active;
  const bindings = value2.input.getBindings();
  const apply = value7 => {
    if (value7 !== value3) {
      value2.audio.ui("toggle");
      gymValue1 = value7;
      setValue(value7);
    }
  };
  const apply2 = value7 => apply(cycleSelection(gymTable2.map(record => record.id), value3, value7));
  useLayoutEffect(() => {
    ref.current?.focus(value4.moves[0].id);
  }, [value3]);
  const values = [...new Set((entry.makes ?? []).map(gymHelper2).filter(item => item && item !== entry.name))];
  const value6 = gymHelper1(entry, kind, bindings);
  const items = [gymHelper1(value4, kind, bindings), ...value4.notes].filter(item => !!item);
  return jsx(MenuFocusLayer, {
    class: "moves over",
    initial: value4.moves[0].id,
    onBack: value.onBack,
    onFocus,
    handle: current => {
      ref.current = current;
    },
    acts: [{
      a: "back",
      label: "Back",
      run: value.onBack
    }, {
      a: "tabL",
      b: "tabR",
      label: "Next page",
      run: () => apply2(-1)
    }, {
      a: "tabR",
      label: "",
      quiet: true,
      run: () => apply2(1)
    }],
    children: [jsx("div", {
      class: "moves-shade"
    }), jsx(MenuSlab, {
      side: "l",
      w: compact ? 1060 : 1100
    }), jsx("h1", {
      class: "m-title moves-title",
      children: "The moves"
    }), jsx("nav", {
      class: "moves-rail",
      children: gymTable2.map(record => jsx("button", {
        type: "button",
        tabIndex: -1,
        class: classNames(record.id === value3 && "on"),
        onClick: () => apply(record.id),
        children: record.title
      }, record.id))
    }), jsx("div", {
      class: "m-rows moves-rows",
      "data-wrap": "y",
      "data-scroll": true,
      children: [jsx("p", {
        children: value4.when
      }), value4.moves.map(record => jsx(MenuButton, {
        id: record.id,
        class: "m-row",
        snd: "none",
        onClick: () => {},
        children: [jsx("span", {
          class: "m-opt-k",
          children: record.name
        }), gymHelper3(record.actions) && jsx("em", {
          children: gymHelper3(record.actions)
        }), jsx(gymHelper4, {
          press: record.actions.slice(-1)
        })]
      }, record.id))]
    }, value3), jsx("div", {
      class: "moves-about",
      children: items.map(children => jsx("p", {
        children
      }, children))
    }), jsx("article", {
      class: "moves-one",
      children: [jsx("div", {
        class: "moves-name",
        children: jsx(FittedMenuText, {
          text: entry.name,
          max: 150,
          class: "nick-word"
        })
      }), jsx("p", {
        class: "moves-how",
        children: [jsx("b", {
          children: gymSettings2[entry.touch]
        }), entry.way && jsx("span", {
          children: gymSettings1[entry.way]
        }), entry.or && jsx("span", {
          class: "moves-or",
          children: ["or ", jsx(gymHelper4, {
            press: entry.or
          })]
        })]
      }), entry.actions.length > 1 && jsx(gymHelper4, {
        press: entry.actions
      }), jsx("p", {
        class: "moves-tip",
        children: [entry.tip, value6 && jsx(Fragment, {
          children: [" ", value6]
        })]
      }), values.length > 0 && jsx("p", {
        class: "moves-makes",
        children: values.length > 6 ? `${values.slice(0, 6).join(", ")} and ${values.length - 6} more` : values.join(", ")
      })]
    }, value5)]
  });
}
const gymText1 = "rimlight.gym";
function gymHelper6() {
  const value = useGameUiContext();
  const {
    nav,
    flow
  } = value;
  const app = useGameApp();
  const enabled = !app.profile.tutorialDone;
  const [value2] = useState(flow.graduated);
  const [value3, onFocus] = useState(enabled ? "lesson" : "court");
  const [value4, setValue] = useState("none");
  const [start, setValue2] = useState(() => {
    const value7 = gymHelper7();
    if ([...app.roster, ...app.profile.customs].some(record => record.id === value7)) {
      return value7;
    }
    return app.roster[1].id;
  });
  const [value5, onChange] = useState("underline");
  const value6 = app.character(start);
  const cast = (value4 === "court" ? practiceTeams(app, start, value5).flat() : value3 === "lesson" ? lessonTable5 : []).map(item => app.character(item));
  focusHelper11(value4 === "court" ? "court" : "title", value4 === "court" ? {
    court: value5,
    cast
  } : {
    lit: true,
    padL: 760,
    cast
  });
  const onPick = value7 => {
    flow.graduated = false;
    if (value7 === "lesson") {
      app.audio.ui("start");
      lessonHelper2(app, flow);
    } else {
      if (value7 === "court") {
        setValue("court");
      } else {
        if (value7 === "moves") {
          setValue("moves");
        } else {
          SideSelection(value);
        }
      }
    }
  };
  const onClick = () => {
    app.audio.ui("start");
    try {
      localStorage.setItem(gymText1, start);
    } catch {}
    launchPractice(app, flow, start, value5);
  };
  const apply = () => setValue("none");
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: "gym",
      name: "gym",
      initial: value3,
      handle: value7 => {
        if (value2) {
          value7.focus("play");
        }
      },
      onFocus,
      onBack: () => {
        flow.graduated = false;
        nav.back();
      },
      acts: [{
        a: "back",
        label: "Menu",
        run: () => {
          flow.graduated = false;
          nav.back();
        }
      }, {
        a: "confirm",
        label: "Select"
      }],
      children: [jsx("div", {
        class: "menu-shade"
      }), jsx("h1", {
        class: "m-title gym-title",
        children: value2 ? "You will do" : "Open gym"
      }), jsx("p", {
        class: "gym-say",
        children: value2 ? "You can run, jump and turn the lights off. Now go lose to somebody real." : enabled ? "Eleven things to learn. Four minutes. Five if you argue." : "The janitor left at nine. The door never closed right, so here we are."
      }), jsx(WordMenu, {
        class: classNames("gym-list", value4 === "court" && "idle"),
        size: 140,
        at: value3,
        onPick,
        items: [{
          id: "lesson",
          word: "The lesson",
          line: "Walk, shoot, embarrass somebody, fly.",
          note: enabled ? "Start here" : "Passed"
        }, {
          id: "court",
          word: "Shoot around",
          line: "Two on your side. Three who judge."
        }, {
          id: "moves",
          word: "The moves",
          line: "Every button, every trick, nobody laughing."
        }, ...(value2 ? [{
          id: "play",
          word: "A real one",
          line: "Pick a side. They won't be nice about it."
        }] : [])]
      })]
    }), value4 === "court" && jsx(MenuFocusLayer, {
      class: "drawer",
      initial: "go",
      onBack: apply,
      acts: [{
        a: "back",
        label: "Back",
        run: apply
      }, {
        a: "left",
        b: "right",
        label: "Change"
      }, {
        a: "confirm",
        label: "Select"
      }],
      children: [jsx(loadingHelper1, {
        c: app.courts.find(record => record.id === value5)
      }), jsx("div", {
        class: "drawer-shade light",
        onClick: apply
      }), jsx(MenuSlab, {
        side: "r",
        w: 760,
        class: "drawer-slab gym-setup",
        children: [jsx("h2", {
          class: "m-title",
          children: "Shoot around"
        }), jsx(MenuButton, {
          id: "who",
          class: "gym-who",
          style: cssVariables({
            "--c": athleteAccent(app.crews, value6)
          }),
          onClick: () => setValue("who"),
          children: [jsx(AthletePortrait, {
            c: value6
          }), jsx("span", {
            children: ["Who", jsx("b", {
              children: value6.nick
            })]
          })]
        }), jsx("div", {
          class: "m-rows",
          children: jsx(OptionRow, {
            id: "where",
            label: "Where",
            value: value5,
            options: app.courts.map(record => ({
              v: record.id,
              label: record.name
            })),
            onChange
          })
        }), jsx(MenuButton, {
          id: "go",
          class: "m-cta",
          snd: "none",
          onClick,
          children: "Get the ball"
        })]
      })]
    }), value4 === "who" && jsx(AthletePicker, {
      title: "Who are you",
      start,
      onBack: () => setValue("court"),
      onPick: record => {
        setValue2(record.id);
        setValue("court");
      }
    }), value4 === "moves" && jsx(gymHelper5, {
      onBack: apply
    })]
  });
}
function gymHelper7() {
  try {
    return localStorage.getItem(gymText1) ?? "";
  } catch {
    return "";
  }
}

export { gymHelper6 }
