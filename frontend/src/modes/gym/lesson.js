// Lesson objectives, progression and timings. See issues 106.

import { matchPhases, teamOf } from '../../catalog/rules.js'
import { launchSetup } from '../pickup/setup.js'
import { streetRules } from '../pickup/rules.js'
import { hideLessonPrompt, showLessonPrompt } from '../../ui/hud/lesson.js'
import { lengthXZ } from '../../match/math.js'

const isTeamEvent = (event, observation) => event.a >= 0 && teamOf(event.a) === observation.team;
const offensiveLessons = [{
  id: "move",
  title: "Walk around",
  text: "Nobody here will stop you.",
  actions: ["move"],
  need: 4,
  at: value => value.walked / 3.2,
  nudge: "Any direction. The court is yours."
}, {
  id: "turbo",
  title: "Now run",
  text: "The light at your feet is your breath.",
  actions: [["move", "turbo"]],
  need: 3,
  at: value => value.ran / .55,
  nudge: "Hold it down while you move. Let the light fill up again."
}, {
  id: "shoot",
  title: "Put one up",
  text: "Hold it. Let go at the top of the jump.",
  actions: ["shoot"],
  need: 2,
  on: (event, second) => isTeamEvent(event, second) && (event.type === "release" && event.k <= 1 || event.type === "dunk") ? 1 : 0,
  nudge: "Walk closer. Hold, wait for the top, let go."
}, {
  id: "pass",
  title: "Share it",
  text: "It goes where you point.",
  actions: ["pass"],
  pad: [["move", "pass"]],
  need: 2,
  on: (event, second) => event.type === "catch" && event.b === second.passer && second.passer >= 0 ? 1 : 0,
  nudge: "Look at a teammate and press it."
}, {
  id: "trick",
  title: "Three in a row",
  text: "A direction and the button. Never the same twice.",
  actions: [["move", "trick"]],
  need: 3,
  on: (event, second) => event.type === "trick" && isTeamEvent(event, second) ? event.v : 0,
  nudge: "Press the next one while the first is still going. Left, then back, then right."
}, {
  id: "dunk",
  title: "Go up",
  text: "Run at the rim. Keep running, then take off.",
  actions: [["move", "turbo", "shoot"]],
  need: 1,
  on: (event, second) => (event.type === "dunk" || event.type === "oop") && isTeamEvent(event, second) ? 1 : 0,
  nudge: "Start from further out, sprint, and press it two steps before the rim."
}, {
  id: "lob",
  title: "Throw it up",
  text: "A live ring around a teammate? Throw. They finish it.",
  actions: ["lob"],
  need: 1,
  on: (event, second) => event.type === "oop" && isTeamEvent(event, second) ? 1 : 0,
  nudge: "Wait until one of them runs at the rim. Then press it once."
}, {
  id: "lights",
  title: "Fire your special",
  text: "Tricks load the tube. Scoring keeps it. Full? Hit it.",
  actions: ["lights"],
  need: 5,
  at: value => Math.min(4, value.v.view.volt[value.team] * 4.2),
  on: (event, second) => (event.type === "lightsOut" || event.type === "special") && event.k === second.team ? 5 : 0,
  nudge: "Three different tricks, then a dunk. Do it again. The tube remembers."
}];
const defensiveLessons = [{
  id: "stance",
  title: "Get low",
  text: "Stay between them and the rim.",
  actions: [["move", "stance"]],
  need: 3,
  at: value => value.low / .7,
  nudge: "Hold it when they have the ball. Slide with them."
}, {
  id: "steal",
  title: "Take it",
  text: "Reach when the ball is on your side. Miss, and they're gone.",
  actions: ["trick"],
  need: 1,
  on: (event, second) => (event.type === "steal" || event.type === "intercept") && isTeamEvent(event, second) ? 1 : 0,
  nudge: "Get within an arm of whoever has it. Then press once."
}, {
  id: "block",
  title: "Get a hand up",
  text: "Jump with the shooter, not after. Send it back or spoil it.",
  actions: ["shoot"],
  need: 1,
  on: (event, second) => event.type === "block" && isTeamEvent(event, second) || event.type === "release" && event.b >= 0 && teamOf(event.b) === second.team && event.v < .55 ? 1 : 0,
  nudge: "Stay close and go up when they do."
}];
const lessonTimeouts = {
  ball: [26, 95],
  stops: [13, 42]
};
const successPauseSeconds = 1.15;
const tutorialHome = ["express", "ledge", "trovao"];
const tutorialAway = ["funnelcake", "whistle", "antenna"];
const lessonCast = [...tutorialHome, ...tutorialAway];
function launchLesson(app, flow, defense = 0) {
  launchSetup(app, flow, {
    mode: "tutorial",
    court: "underline",
    home: tutorialHome,
    away: defense ? ["whistle", "antenna", "satellite"] : tutorialAway,
    rules: {
      ...streetRules,
      target: 21,
      houseRule: false,
      difficulty: 0,
      practice: defense === 0,
      lightsOut: defense === 0
    },
    humans: [{
      device: app.input.active.id,
      team: 0,
      name: app.profile.name
    }]
  });
}
class LessonController {
  constructor(app, flow, graduate) {
    this.app = app;
    this.flow = flow;
    this.graduate = graduate;
  }
  cfg = null;
  steps = offensiveLessons;
  i = 0;
  done = 0;
  t = 0;
  rest = 0;
  over = false;
  ours = false;
  flip = 0;
  see = null;
  x = 0;
  z = 0;
  finish() {
    this.stop();
    this.graduate();
  }
  stop() {
    if (this.cfg) {
      hideLessonPrompt();
      this.cfg = null;
      this.see = null;
    }
  }
  update(dt, scene) {
    if (scene.cfg !== this.cfg) {
      this.begin(scene);
    }
    if (this.app.match?.paused || this.over) {
      return;
    }
    const value4 = this.look(dt, scene);
    if (!value4.live) {
      return;
    }
    if (this.rest > 0) {
      this.rest -= dt;
      if (this.rest <= 0) {
        this.next();
      }
      return;
    }
    const ours = this.steps === defensiveLessons && scene.view.poss === value4.team;
    this.flip = ours === this.ours ? 0 : this.flip + dt;
    if (this.flip > .5) {
      this.ours = ours;
      this.flip = 0;
      this.show();
    }
    if (this.ours) {
      return;
    }
    const step = this.steps[this.i];
    this.t += dt;
    if (step.at) {
      this.count(Math.floor(step.at(value4) + 1e-6));
    }
    if (this.rest > 0) {
      return;
    }
    const [patience, patience2] = this.patience;
    if (this.t > patience2) {
      this.count(step.need);
    } else {
      if (this.t > patience && this.t - dt <= patience) {
        this.show(step.nudge);
      }
    }
  }
  onEvent(event) {
    const see = this.see;
    if (!see || this.over || this.rest > 0) {
      return;
    }
    if (event.type === "pass" && see.live && teamOf(event.a) === see.team) {
      see.passer = event.a;
    }
    const record = this.steps[this.i];
    const value4 = record.on?.(event, see) ?? 0;
    if (value4) {
      this.count(record.id === "trick" || record.id === "lights" ? value4 : this.done + value4);
    }
  }
  begin(scene) {
    this.cfg = scene.cfg;
    this.steps = scene.cfg.rules.practice ? offensiveLessons : defensiveLessons;
    this.i = 0;
    this.over = false;
    this.ours = false;
    this.flip = 0;
    this.see = null;
    this.next(0);
  }
  look(dt, scene) {
    const state = scene.view;
    const me = state.slots[0].athlete;
    const athlete = state.athletes[me];
    const live = state.phase === matchPhases.Live || state.phase === matchPhases.Scored || state.phase === matchPhases.Inbound;
    const see = this.see ?? {
      v: scene,
      me,
      team: scene.cfg.slots[0].team,
      live,
      walked: 0,
      ran: 0,
      low: 0,
      passer: -1
    };
    if (this.see && see.me === me && state.phase === matchPhases.Live) {
      const value4 = lengthXZ(athlete.x - this.x, athlete.z - this.z);
      if (value4 < .6) {
        see.walked += value4;
      }
      if (athlete.sprinting) {
        see.ran += dt;
      }
      if (athlete.stance && !this.ours) {
        see.low += dt;
      }
    }
    this.x = athlete.x;
    this.z = athlete.z;
    see.v = scene;
    see.me = me;
    see.live = live;
    this.see = see;
    return see;
  }
  get patience() {
    if (this.steps === offensiveLessons) {
      return lessonTimeouts.ball;
    }
    return lessonTimeouts.stops;
  }
  count(progress) {
    const {
      need
    } = this.steps[this.i];
    const done = Math.min(need, Math.max(this.done, progress));
    if (done !== this.done) {
      this.done = done;
      this.show();
      this.app.audio.ui(done >= need ? "ready" : "lock");
      if (done >= need) {
        this.rest = successPauseSeconds;
      }
    }
  }
  show(nudge) {
    if (this.ours && this.rest <= 0) {
      showLessonPrompt({
        title: "Your ball",
        text: "Not what we're here for. Throw it up, then it's theirs.",
        actions: ["shoot"],
        tone: "cold"
      });
      return;
    }
    const step = this.steps[this.i];
    showLessonPrompt({
      title: step.title,
      text: nudge ?? (this.t > this.patience[0] ? step.nudge : step.text),
      actions: this.app.input.active.kind === "pad" && step.pad || step.actions,
      progress: {
        done: this.done,
        total: step.need
      },
      tone: this.steps === offensiveLessons ? "hot" : "cold"
    });
  }
  next(index16 = this.i + 1) {
    this.i = index16;
    this.done = 0;
    this.t = 0;
    this.rest = 0;
    if (this.see) {
      Object.assign(this.see, {
        walked: 0,
        ran: 0,
        low: 0,
        passer: -1
      });
    }
    if (index16 < this.steps.length) {
      this.show();
      return;
    }
    this.over = true;
    if (this.steps === offensiveLessons) {
      showLessonPrompt({
        title: "Now they want it",
        text: "Same court. This time they play back."
      });
      setTimeout(() => {
        if (this.over && this.cfg) {
          launchLesson(this.app, this.flow, 1);
        }
      }, 1900);
    } else {
      showLessonPrompt({
        title: "That's all of it",
        text: "The rest is showing off."
      });
      setTimeout(() => {
        if (this.over && this.cfg) {
          this.finish();
        }
      }, 2600);
    }
  }
}

export { LessonController, launchLesson, lessonCast }
