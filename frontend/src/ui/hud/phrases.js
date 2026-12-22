// Callout templates, labels and scheduling. See issues 093.

const rotations = [];
class PhraseRotation {
  constructor(all) {
    this.all = all;
    rotations.push(this);
  }
  left = [];
  last;
  next(value4 = Math.random()) {
    if (!this.left.length) {
      this.left = [...this.all];
    }
    const length = this.left.length;
    let minValue = Math.min(length - 1, Math.floor(value4 * length));
    if (length > 1 && this.left[minValue] === this.last) {
      minValue = (minValue + 1) % length;
    }
    this.last = this.left[minValue];
    this.left.splice(minValue, 1);
    return this.last;
  }
  refill() {
    this.left = [];
    this.last = undefined;
  }
}
const resetPhrases = () => {
  for (const rotation of rotations) {
    rotation.refill();
  }
};
const fillCallout = (template, fields) => template.replace(/\{(\w)\}/g, (first, second) => fields[second] ?? "");
const phrases = (...value) => new PhraseRotation(value);
const calloutPhrases = {
  ankles: phrases("ANKLES", "SIT DOWN", "COOKED", "TIMBER", "GET UP", "NO REFUNDS", "FLOOR SEATS", "STAY DOWN", "WRONG WAY", "BYE, KNEES", "TWISTED", "HELLO, FLOOR"),
  anklesSub: phrases("{a} said left. {a} lied.", "{b} folded like a lawn chair", "one dribble. {b} is furniture now.", "{b} bought that fake, paid cash", "mop, please. {b} spilled.", "{b} ~slipped~ got cooked", "nobody even touched {b}", "{b} is still guarding the first move", "buy {b} a handrail", "{b} took the stairs. All of them.", "{b} needs a map and a nap", "somebody help {b} up. Not you, {a}.", "{b} is down there looking for change"),
  block: phrases({
    t: "NO DUMPING",
    s: "this means you, {b}"
  }, {
    t: "NO LITTERING",
    s: "{b}, pick that up"
  }, {
    t: "BEWARE OF {a}",
    s: "doesn’t even bark"
  }, {
    t: "WEAK",
    s: "signed, {a}"
  }, {
    t: "NOT TODAY",
    s: "tomorrow looks bad too, {b}"
  }, {
    t: "GET THAT OUT",
    s: "{a} just cleaned in here"
  }, {
    t: "TAKE IT HOME",
    s: "practice there, {b}"
  }, {
    t: "POST NO BRICKS",
    s: "or {a} takes them down"
  }, {
    t: "LOW CEILING",
    s: "{a} is the ceiling"
  }, {
    t: "ROAD CLOSED",
    s: "so is the sky, {b}"
  }, {
    t: "OUT OF ORDER",
    s: "like that shot, {b}"
  }, {
    t: "AIR RIGHTS",
    s: "sold to {a}"
  }, {
    t: "STAND BACK",
    s: "{a} is throwing things"
  }, {
    t: "DENIED",
    s: "next window, {b}"
  }, {
    t: "DO NOT FEED {a}",
    s: "too late, {b}"
  }, {
    t: "NO PARKING",
    s: "{b} got towed"
  }, {
    t: "NO VACANCY",
    s: "try the fence, {b}"
  }, {
    t: "NO TRESPASSING",
    s: "{a} lives up here"
  }),
  steal: phrases("THIS BALL BELONGS TO", "UNDER NEW MANAGEMENT", "GRIP SOLD SEPARATELY", "THANKS FOR HOLDING IT", "FINDERS KEEPERS", "YOU LEFT THIS OPEN", "REPOSSESSED", "SAY GOODBYE TO IT", "NOT YOURS ANYMORE"),
  intercept: phrases("WRONG NUMBER", "LOUDEST PASS IN TOWN", "READ IT LIKE A MENU", "WHO WAS THAT TO", "THAT WAS FOR ME, RIGHT", "GIFT RECEIVED", "CHANGE OF ADDRESS", "SAW THAT LAST WEEK"),
  perfect: phrases("BUTTER", "CLEAN", "STUPID CLEAN", "SMOOTH", "DEAD ON", "SILK", "ON THE DOT", "GREEN", "RIGHT THERE"),
  cash: phrases("MONEY", "CASH", "IN THE BANK", "ALL NET", "NO NOTES", "TOO EASY", "KEEP THE CHANGE", "PAID", "RENT’S PAID", "RECEIPT?"),
  deepSub: phrases("from the bus stop", "{a} shot that from tomorrow", "disrespectful from there", "different zip code", "nobody guards the parking lot", "the rim had to squint", "bad shot, until it wasn’t", "{a} gets mail out there", "from outside the pizza place", "who left {a} out there", "damn, {a}. From THERE?", "that arc had a layover"),
  oop: phrases("ROOM SERVICE", "TOP SHELF", "STILL WARM", "GOING UP", "ROOF PARTY", "AIR MAIL", "NEVER LANDED", "ORDER UP", "OVER YOUR HEADS"),
  oopSub: phrases("{b} threw it away. {a} didn’t.", "{b} cooked, {a} ate", "{b} tossed, {a} bossed", "{a} was up there waiting", "nobody invited {o}", "{o} watched the whole delivery", "{b} to {a}, no stops"),
  moon: phrases("MOONSHOT"),
  moonSub: phrases("came down with snow on it", "{a} called it in from orbit", "tracked by two airports", "{o} had time to pray about it", "up so long it needed a passport", "ground control says hi, {o}", "gravity wants an apology"),
  brokeSub: phrases("first the ankles, then the roof", "{b} is still down there", "{b}, you missed the good part", "sit, {b}. Stay. Watch.", "two crimes, one possession", "{b} heard it from the floor"),
  stoleSub: phrases("stolen goods, express delivery", "from your hands to your rim", "{o} packed that lunch. {a} ate it.", "took it down there, left it up here", "thanks for carrying it this far, {o}", "borrowed it, broke it", "evidence is hanging on the rim"),
  lead: phrases({
    t: "{c} ON TOP",
    s: "by {n}, and loud about it"
  }, {
    t: "{c} IN FRONT",
    s: "somebody tell {o}"
  }, {
    t: "MOVE OVER, {o}",
    s: "{c} by {n}"
  }, {
    t: "{c} WENT PAST",
    s: "no signal, no sorry"
  }, {
    t: "{c} TOOK THE KEYS",
    s: "up {n}"
  }, {
    t: "NEW BOSS",
    s: "{c} by {n}"
  }, {
    t: "{c} GOT IT",
    s: "{o} had it a minute ago"
  }),
  run: phrases("{n}–0 RUN"),
  runSub: phrases("no timeouts out here", "{o}, say something", "somebody wake {o} up", "it’s getting rude", "{c} can smell breakfast", "{o}, call somebody", "cover the kids’ eyes", "this court tilts", "mercy costs extra", "lights are still on, {o}"),
  gamePoint: phrases("GAME POINT"),
  gamePointSub: phrases("{o}, find a miracle", "one more and everybody goes home", "last call, {o}", "next bucket pays for everything", "{o}, now would be good", "jokes are over. One more."),
  gamePointDeep: phrases("one from deep ends it", "{o}, hands up out there", "somebody guard the arc", "range ends this one"),
  clock: phrases("TOO SLOW", "TIME’S UP", "EXPIRED", "CLOCK’S DEAD"),
  clockSub: phrases("whole clock, zero ideas", "that was a nap with a ball in it", "the clock ate it", "ball goes to whoever is awake", "you had all night", "shoot it. That’s the job.", "sorry, did we wake you"),
  powerBack: phrases("POWER’S BACK", "LIGHTS ARE BACK"),
  lightsOutSub: phrases("every bucket counts two more. Sorry, {o}.", "{a} did that on purpose", "{o}, hold hands", "run, {o}", "{c} can see in the dark", "night shift starts now", "{o}, start guessing"),
  special: {
    lights: phrases("{o}, hold hands"),
    fire: phrases("{c} can’t miss. {o} can’t watch.", "somebody call {o}’s insurance", "guard them with a hose, {o}", "smells like {o}", "every bucket pays one more", "hot hands, cold {o}"),
    air: phrases("gravity took the night off", "{o}, bring a ladder", "{c} left the building", "the rim is the floor now", "{o}, look up", "planes, watch out for {c}"),
    freeze: phrases("{o} forgot how legs work", "{o}, stay right there", "somebody defrost {o}", "{c} turned off the heating", "nice statue, {o}", "chill, {o}. No, really."),
    quake: phrases("{o}, mind the floor", "timber", "{c} moved the neighborhood", "everybody sit down, {o}", "{o} found the ground", "check on the building")
  },
  plug: phrases("PLUG PULLED", "SHUT IT DOWN", "PARTY’S OVER"),
  plugSub: phrases("{a} sent it back", "{o} still owes for that", "{a} is no fun at all", "refunds? no, {o}"),
  lightsOnSub: phrases("{a} killed the mood", "party’s over. {a} did it.", "{o} can see their mistakes now", "{a} don’t do darkness", "{a} paid the bill", "show’s over, {o}"),
  seven: phrases("SEVEN PIECE", "SEVEN DEEP"),
  sevenSub: phrases("extra sauce, no napkins", "{a} forgot there is a rim", "{o} is dizzy just watching", "somebody check that ball for strings", "one for every day of the week", "{a}, leave some for tomorrow"),
  winMain: phrases("OUR COURT", "WINNERS STAY", "WHO’S NEXT", "RENT IS PAID", "CLASS DISMISSED", "SWEEP UP"),
  winSub: phrases("{o} can walk home quietly", "{o}, thanks for the exercise", "{o} will say it was the lights", "{o}, leave the ball", "the fence is that way, {o}", "wash those shirts and come back, {o}", "next crew, bring snacks"),
  call: phrases("HERE", "OPEN", "YO", "OVER HERE", "SWING IT", "I’M FREE", "ROCK", "HELLO?", "FEED ME", "WIDE OPEN", "WAKE UP"),
  callLob: phrases("LOB IT", "UP TOP", "THROW IT UP", "SKY", "AT THE RIM", "PUT IT UP THERE")
};
const ankleCaptions = phrases({
  top: "LOST",
  star: "b",
  mid: "LAST SEEN BELOW",
  foot: "NO REWARD"
}, {
  top: "NOW SHOWING",
  star: "a",
  mid: "FEATURING",
  foot: "AS THE FLOOR"
}, {
  top: "SAY CHEESE",
  star: "a",
  mid: "STANDING ON",
  foot: "WALLET SIZES AVAILABLE"
}, {
  top: "LIVE ON THIS CORNER",
  star: "a",
  mid: "WITH",
  foot: "IN THE WAY"
}, {
  top: "WEATHER WARNING",
  star: "a",
  mid: "FALLING ON",
  foot: "STAY INDOORS"
}, {
  top: "BY POPULAR DEMAND",
  star: "a",
  mid: "VERSUS",
  foot: "NO REMATCH PLANNED"
}, {
  top: "NEW FLOOR BY",
  star: "a",
  mid: "MATERIAL:",
  foot: "FREE ESTIMATES"
}, {
  top: "SPACE RESERVED FOR",
  star: "a",
  mid: "ABOVE",
  foot: "UNTIL FURTHER NOTICE"
}, {
  top: "ART SHOW TONIGHT",
  star: "a",
  mid: "MIXED MEDIA ON",
  foot: "BRING A HELMET"
}, {
  top: "ANYBODY KNOW THIS FACE",
  star: "b",
  mid: "FELL OFF",
  foot: "KEEP IT"
});
const fakeReplies = phrases("{b} jumped. Cute.", "stay seated next time, {b}", "{b} got the best view in town", "excuse me, {b}", "{b} held the door", "{b} was in the way. Was.", "{b} makes a good doormat", "through {b}, no toll", "hold still, {b}");
const finishPhrases = {
  slam: {
    lines: ["SLAM"],
    say: phrases("nothing fancy, just rude", "quick and disrespectful", "no paperwork", "that was the polite one", "wiped both feet on the rim")
  },
  hammer: {
    lines: ["TWO-HAND", "HAMMER"],
    say: phrases("both hands, one opinion", "the rim wants a lawyer", "two hands, zero manners", "nailed it shut, {o}")
  },
  tomahawk: {
    lines: ["TOMA", "HAWK"],
    say: phrases("from behind the ear", "started that one last week", "chopped, stacked, delivered", "{a} buried that")
  },
  reverse: {
    lines: ["REVERSE"],
    say: phrases("backwards and still better", "back door, front page", "watched your face the whole way", "{a} knows the rim by heart")
  },
  pump: {
    lines: ["DOUBLE", "PUMP"],
    say: phrases("yes, no, yes", "the second one was just mean", "up there long enough to pay rent", "hung up there reading the paper")
  },
  windmill: {
    lines: ["WIND", "MILL"],
    say: phrases("free power for the block", "somebody turn {a} off", "unplug {a}", "went around like gossip", "hold on to your hats")
  },
  turn: {
    lines: ["FULL", "TURN"],
    say: phrases("checked on {o} halfway", "took the scenic route", "lost everybody at the first corner", "{a} came back around")
  },
  cradle: {
    lines: ["ROCK-A", "BYE"],
    say: phrases("sleep well, {o}", "rocked it, then dropped it", "no bedtime story", "shh")
  },
  sidedoor: {
    lines: ["SIDE", "DOOR"],
    say: phrases("no knock, no shoes off", "came in with the groceries", "slid in owing rent", "nobody locked it")
  },
  underpass: {
    lines: ["UNDER", "PASS"],
    say: phrases("that’s not what pants are for", "through the legs, over the top", "low bridge, high opinion", "shortcut")
  },
  glass: {
    lines: ["OFF THE", "GLASS"],
    say: phrases("{a} passes to {a}", "only {a} was worth passing to", "best teammate is a wall", "asked the backboard first")
  },
  cyclone: {
    lines: ["CYCLONE"],
    say: phrases("tie down your garbage cans", "twice around, once through", "two full turns, no ticket", "still dizzy down here")
  },
  scorpion: {
    lines: ["SCORPION"],
    say: phrases("spine like a question mark", "sting in the tail", "bent over backwards for you, {o}")
  },
  comet: {
    lines: ["COMET"],
    say: phrases("came in from another park", "make a wish, {o}", "left the ground last week")
  },
  breaker: {
    lines: ["CIRCUIT", "BREAKER"],
    say: phrases("that’s the whole street", "warranty void", "call the power company", "fuse box is that way")
  },
  stairwell: {
    lines: ["STAIR", "WELL"],
    say: phrases("third floor, no elevator", "used {o} as a step", "took them two at a time")
  },
  eclipse: {
    lines: ["ECLIPSE"],
    say: phrases("don’t look straight at it", "bring a flashlight, {o}", "dark in the middle of the dark")
  },
  meteor: {
    lines: ["METEOR"],
    say: phrases("dinosaurs had it easier", "check the street for cracks", "there will be a crater")
  }
};

export { PhraseRotation, ankleCaptions, calloutPhrases, fakeReplies, fillCallout, finishPhrases, resetPhrases }
