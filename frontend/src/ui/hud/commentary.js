// Commentary data, rivalries and introductions. See issues 093.

import { CalloutsController18, CalloutsController3, calloutsHelper1, calloutsHelper2, calloutsHelper4, calloutsHelper5, calloutsHelper6, calloutsHelper7 } from './callouts.js'
import { athleteCount, attackSign, courtDimensions, matchPhases, teamOf, teamSize } from '../../catalog/rules.js'
import { clamp, damp, hashText, lengthXZ, randomUnit } from '../../match/math.js'
import { ScoreController1, ScoreController2, ScoreController3, ScoreController4, ScoreController5, scoreHelper10, scoreHelper11, scoreHelper12, scoreHelper13, scoreHelper21, scoreHelper29, scoreHelper31, scoreHelper32, scoreHelper38, scoreHelper41, scoreHelper46, scoreHelper9 } from './score.js'
import { iconsHelper5 } from '../icons.js'
import commentarySettings1 from '../../data/ui/hud/commentary/commentarySettings1.json' with {type:'json'}
import commentarySettings3 from '../../data/ui/hud/commentary/commentarySettings3.json' with {type:'json'}

const commentaryHelper1 = (x, y, about, page) => {
  let result = null;
  return {
    a: x,
    b: y,
    about,
    page,
    lines: () => result ??= calloutsHelper4(page)
  };
};
const commentaryTable1 = [commentaryHelper1("cannonball", "thorn", "one splash, eleven dead roses", `
    a.tip    How are the roses? // They're DEAD, Otis.
    b.tip    I named a slug after you. // Is it a BIG slug?
    a.score  Splash. Sorry, roses. // Do NOT say roses.
    a.score  Another bed. Another splash. // I charge by the petal.
    b.score  That's for bed number six. // It was ONE splash!
    b.score  Pulled up by the root. // I don't HAVE roots! I float!
    a.take   Watered you again. // Stop. Watering. Things.
    b.take   Keep off. There's a sign now. // I can't read when I'm airborne.
    a.down   Look at that. A flowerbed. // I can smell chlorine.
    b.down   Good. Lie there. Fertilize. // The floor's nicer than your roses.
    a.won    Chlorine wins again. // I'm planting cacti.
    b.won    The roses send regards. // Which ones? The wet ones?`), commentaryHelper1("turnstile", "matinee", "nine films, zero tickets", `
    a.tip    What's on? I'll see it free. // You owe me for nine films.
    b.tip    Nine films. No tickets. // The last one was bad, Vera.
    a.score  Got in again. No ticket. // There's a FENCE!
    a.score  Best seat in the house. // PAY for the seat.
    b.score  That's the price of admission. // I've never heard that word.
    b.score  Sold out. // I'll stand.
    a.take   In through the side. // I nailed that side shut!
    b.take   Ticket, please. // It's in my other jacket.
    b.down   Remain seated. // I didn't pay for this seat.
    a.won    Same time tomorrow? // Bring MONEY.
    b.won    That makes ten films. // I was IN this one!`), commentaryHelper1("tilt", "whistle", "a lifetime ban and machine twelve", `
    a.tip    Your name's on machine twelve! // I saw how you spelled it.
    b.tip    You're still banned. // From a PUDDLE. In a HOLE.
    a.score  No running, no diving, no defense! // That's another summer.
    a.score  Go on! Blow the whistle! // I'm saving my breath for the ban.
    b.score  Ban extended. // I'm already banned for LIFE!
    b.score  Walked past you. WALKED. // That's not even a real speed!
    a.take   Confiscated! How's THAT feel? // Give. It. Back.
    b.take   Confiscated. Again. // You still have my joystick!
    b.down   What did I say about diving? // I was FLYING!
    a.won    I'm in the pool tomorrow. IN it. // Over my flip-flops.
    b.won    See you in forty years. // I'll be at the fence!`), commentaryHelper1("antenna", "filament", "one mast, twelve listeners", `
    a.tip    Your mast is eating my signal. // Oh! You're the humming!
    b.tip    I hear your show at lunch. // ...That's listener twelve.
    a.score  Received. Loud. Clear. // Could you do that quieter?
    b.score  Was I in the way again? // For nine YEARS, Lumi.
    b.score  Is it clearer now? // It was clearer BEFORE.
    a.take   Blocked. How do YOU like it? // Is this about the mast?
    b.take   I turned you down a bit. // You can DO that?
    a.won    Tonight's headline: me. // I'll listen. I'm right there.
    b.won    I'll move the mast. A bit. // ...Thank you.`), commentaryHelper1("riptide", "midnight", "the forty-first wallet", `
    a.tip    Forty-one was mine, you know. // It only had sand in it.
    b.tip    Still no wallet, Koa? // Still no shame, Nova?
    a.score  That goes in my wallet. MINE. // What wallet?
    b.score  Go on, put it in your... oh. // That was my SAVINGS.
    b.score  I bought these shoes with it. // I KNEW it.
    a.take   Now we're even. // Check again.
    b.take   Forty-three. Also yours. // I only had the ONE!
    b.down   Lie still. I'm browsing. // Hands off my pockets.
    a.won    Loser returns the wallet. // I'll mail you the sand.
    b.won    Drinks are on me. On you. // So you DO have it.`), commentaryHelper1("bigbatch", "blackice", "two tons of rice", `
    a.tip    Two tons of rice, Noor. Where? // Eaten.
    b.tip    Hungry? // YOU'RE asking ME?
    a.score  That's for the rice! // Nice rice.
    b.score  Delicious. // Does she mean my RICE?
    b.score  Seconds. // That was TWO TONS of seconds!
    a.take   I'm taking it back by the spoon. // Long night.
    b.take   This too. // First the rice. Now THIS.
    a.won    My rice. My door. Friday. // Thursday.
    b.won    Needed salt. // She COOKED it?`), commentaryHelper1("trovao", "ohm", "ninety drums and one good sleeper", `
    a.tip    Ninety drums. Under your window. // That was you? I slept.
    b.tip    Is it loud? I never notice. // I will MAKE you notice.
    a.score  Did you hear THAT one? // Somebody say something?
    a.score  Blink! Just once! For me! // I did. In March.
    b.score  Nice and quiet here. // You do this on PURPOSE!
    a.take   Dance! One step! ONE! // I'm saving it.
    b.take   Shh. // Did you just SHUSH a drum?
    a.down   He MOVED! Everybody saw! // Gravity did that.
    a.won    You tapped your foot. I SAW it. // Cramp.
    b.won    Good night. I mean that. // A HUNDRED drums. Tomorrow.`), commentaryHelper1("ladeira", "ledge", "stairs or no stairs", `
    a.tip    Four hundred steps. With a bag. // Forty floors. No stairs.
    b.tip    I hear you use the stairs. // Every day. What do YOU carry?
    a.score  That's for the top floor. // I LIVE on the top floor.
    b.score  Short cut. // There are no short cuts.
    b.score  You were on the landing. // I was resting my BAG.
    a.take   Sorry we missed you. // I was RIGHT here.
    b.take   Nobody delivers up here. // I did. Twice. You were out.
    b.down   See? That's a floor. // I know what a floor is.
    a.won    Race you. The stairs. Now. // I'll wait at the top.
    b.won    You're breathing hard. // I'm breathing CORRECTLY.`), commentaryHelper1("orchid", "funnelcake", "a three out of ten for the bouquet", `
    a.tip    Still weeping at weddings? // You made the BRIDE weep!
    b.tip    You gave the bouquet a THREE! // It was a generous three.
    a.score  That was a nine. For reference. // Those were BEAUTIFUL lilies!
    b.score  What do you give THAT? // A two. One for the noise.
    b.score  And that's for my sister! // Tell her I liked the ribbon.
    a.take   Withdrawn from competition. // Just like the BOUQUET!
    b.take   Judge THIS! // Derivative.
    a.won    You're leaking again. // It's the PIER! It's damp!
    b.won    Come to the next wedding! // I'll bring a pencil.`), commentaryHelper1("express", "tumbleweed", "a truck called Mabel", `
    a.tip    That truck's got a year. Tops. // You take that back.
    b.tip    Mabel says hello. She's purring. // That's not purring. That's a rod.
    a.score  THAT'S how brakes should sound. // Leave my truck out of this.
    b.score  Hear that? Old engine, working. // Old engine, begging.
    a.take   Keeping this for parts. // You said that about my TRUCK.
    b.take   My truck hit a wall like you once. // And who fixed the wall?
    a.down   There's your problem. // I'm FINE. The truck's FINE.
    a.won    Bring the truck in. I'll be gentle. // She doesn't like you.
    b.won    Want a ride home? // In THAT?`), commentaryHelper1("extraspicy", "zero", "level five, and he said mild", `
    a.tip    He ate level five and said MILD // It was mild.
    b.tip    I measured it. It was warm. // WARM he said WARM
    a.score  How's that is that mild is it // Getting there.
    b.score  Mild. // STOP SAYING THAT
    b.score  Do you have anything hotter? // I'll get the BIG spoon
    a.take   That's level eight I just made it up // Is there a nine?
    b.take   The bill, please. // You're not DONE you're not DONE
    a.won    One drop you sweated I SAW it // Condensation.
    b.won    My compliments to the kitchen. // Level TEN tomorrow no water`), commentaryHelper1("redwood", "tumbleweed", "the bird that blocked the hook", `
    a.tip    The bird says hello. // That was YOUR bird?
    b.tip    Keep that bird at home. // It goes where it's needed.
    a.score  One for the nest. // I'm buying a cat.
    b.score  No bird tonight. // It's watching.
    a.take   It showed me how. // I KNEW it was coached.
    a.won    It wants the feather back. // That's evidence.
    b.won    Tell the bird who won. // It saw. It's sulking.`)];
const commentaryTable2 = [commentaryHelper1("lanes", "whistle", "the stopwatch and the rulebook", `
    a.good   Good turn. Now walk back. // You timed me. I saw you.
    b.good   Eleven seconds to jump that high. // Worth every one.`), commentaryHelper1("cannonball", "whistle", "splashing", `
    a.good   What's the rule on splashing? // More?
    a.bad    Otis. Feet first next time. // Belly first. Always.`), commentaryHelper1("express", "laststop", "the night shift", `
    a.good   Quiet, that wheel. // Greased it for you, Sol.
    b.good   You hum flat, you know. // Mm-hm. Hmm-hm.`), commentaryHelper1("turnstile", "laststop", "the gate at platform two", `
    a.good   I fixed that gate twice. // I know. Thank you.
    b.good   You could've ridden for free! // I like to walk.`), commentaryHelper1("forklift", "blackice", "three words a year", `
    a.good   Nice. // She said NICE. Did you hear it?
    b.good   Was that a smile? // No.
    b.good   I'm making you a scarf. // Black.`), commentaryHelper1("matinee", "midnight", "being twins", `
    a.good   Same jumper since we were six. // Same complaint since we were six.
    b.good   Give it back. // That's the GAME, Vera.
    b.good   Mom said share. // Mom's not here.`), commentaryHelper1("bigbatch", "extraspicy", "one kitchen, two speeds", `
    a.good   Good but slow but good but slow // Chew your words, Posy.
    b.good   Did you eat today? // Eat WHEN eat WHEN`), commentaryHelper1("steam", "bigbatch", "where he went", `
    a.good   Where's he gone now? // Here.`), commentaryHelper1("orchid", "thorn", "the greenhouse", `
    a.good   That goes in the greenhouse. // South side, please.
    b.good   Eight. You hunched. // I've been digging all day.`), commentaryHelper1("filament", "ohm", "looking up", `
    a.good   Wave once in a while. // I DO wave! Look UP!
    b.good   You moved! I saw it from up there! // Don't tell anyone.`), commentaryHelper1("breaker", "ohm", "the payroll", `
    b.good   That's why I pay you. // You pay me?`), commentaryHelper1("pipa", "trovao", "six in the morning", `
    a.good   That deserves ninety drums! // Not at six again. Please.
    b.good   I felt that in the string. // Feel it Tuesday! Bring a recorder!`), commentaryHelper1("antenna", "ledge", "overhead traffic", `
    b.good   Overhead traffic: one Ledge. // Stop reporting me.`), commentaryHelper1("riptide", "tilt", "the van and the arcade", `
    a.good   You're LATE! But nice! // I was early. For tomorrow.
    a.good   BONUS ROUND! Do it AGAIN! // Waves don't do requests.
    b.good   Whose name goes on that one? // YOURS! With an extra letter!`)];
const commentaryHelper2 = (first, second) => commentaryTable1.find(item => item.a === first && item.b === second || item.a === second && item.b === first);
const commentaryHelper3 = (first, second) => commentaryTable2.find(item => item.a === first && item.b === second || item.a === second && item.b === first);
const commentaryText1 = "LATE FEE";
const commentarySource1 = `
  open             LATE FEE on the mic. I'm past due, and so are you.
  open             Good evening. Your call is important to nobody. This is LATE FEE.
  open             This mic runs off my aunt's kitchen. If she makes toast, I'm gone.
  open             There's a bill tonight. I write it. Nobody leaves without it.
  open             {c}. {o}. One ball. Zero adults.
  open             Nine years of complaints on the phone. Tonight I make them.
  open             LATE FEE, that's me, nothing out here comes for free.
  open             Check the mic, check the lights, check on {o}, they don't look right.
  open             Mic check, reality check. {c}, {o}: one of you leaves here a wreck.

  open.deepend     Welcome to the pool. The water left when it saw you shoot.
  open.deepend     High noon in a hole in the ground. {o}, you'll feel right at home.
  open.underline   Ten past one, under the tracks. If I stop talking, that's the train.
  open.underline   Trains every thirty-five seconds down here. Still faster than {o}.
  open.nineclouds  Forty floors up and the elevator's broken. So is {o}'s defense.
  open.nineclouds  Drop the ball off this roof and you get seven seconds to say sorry.
  open.pier        Golden hour on the pier. The gulls have seen you shoot. They told friends.
  open.pier        Wind off the sea tonight. Pack your own excuses, that one's mine.
  open.morro       Two hundred steps up. The grandmothers are watching. Stand up straight.
  open.morro       You climbed all these stairs to lose? That's dedication, {o}.
  open.mirage      Engines off, popcorn out. Tonight's feature is about {o}. It's a short.
  open.mirage      Sixty cars, sixty horns, one screen. Give them something to honk at.
  open.icebox      It's dark till February, the floor is ice, and y'all wore shorts.
  open.icebox      Minus nineteen. Cold hands only count as an excuse once.
  open.lantern     Forty kitchens and not one of them has my order. Let's play angry.
  open.lantern     It rained. Wet ball, wet floor. The only hot thing out here is soup.
  open.glasshouse  Six in the morning in a greenhouse. Everything grows but your jumper.
  open.glasshouse  Butterflies on the left, violence on the scoreboard. Good morning.
  open.crown       Top of Municipal Power. Nine years I worked downstairs. Hello, boss.
  open.crown       I took complaints in this building. Tonight I am the complaint.

  again            Again? {o}, some people collect stamps.
  again            Same crews, same court. {o} asked for a second opinion. Same opinion.
  again            Run it back. I hadn't even finished typing the last bill.

  tip              {a} wins the tip. Enjoy it, that one's free.
  tip              Ball's up, lights are on, meter's running.
  tip              {a} got up there first. {b} got up there eventually.
  tip              Ball in the air, nobody's scared, one of these crews came unprepared.

  score            {a}, easy money. {b} co-signed it.
  score            {b} had good position. To watch.
  score            {s}. I only read it out. I didn't do it to you.
  score            {b} played that like {b} owes {a} money.
  score            {a} on {b}. That's not a matchup, that's a hobby.
  score            {a} walked in like there was a key under the mat.
  score            {b}, you were close. So is my aunt, and she's at home.
  score            {a} gets it! (Gets it!) {b} regrets it! (Regrets it!)
  score            Guard {a}? It's a suggestion. I'm full of those.
  score            {b} waved at {a} going by. Good manners.
  score            Who scored? ({a}!) Who snored? ({b}!)
  score            {b} just made {a}'s highlight tape. No royalties.
  score            {b}, that was your man. Was.
  score            {a} by {b}. I've seen traffic cones try harder.

  deep             {a} made that from outside the service area.
  deep             {b} gave {a} some room. {a} furnished it.
  deep             {a} from so far out, {b} needs a snack for the walk.
  deep             That's too far, {a}. That's rude, {a}. That's good, {a}. DAMN, {a}.
  deep             {a} let that go from the parking lot. It found the front door.
  deep             Nobody's going out there? Fine. Forward {a}'s mail.
  deep             From way out yonder, no time to ponder, {b} stood still and watched it wander.
  deep             {a} shot that from where I park. I don't park close.

  dunk             {a} went up angry and came down famous.
  dunk             Check on the rim. Then check on the rim's family.
  dunk             {a} put that down like a final notice.
  dunk             Damn. {b}'s whole family felt that one.
  dunk             {a} didn't score that. {a} evicted {b}.
  dunk             That's not in the rulebook. I'd know, I'm sitting on it.
  dunk             {a} took flight, hit it right, {b} sleeps under that rim tonight.
  dunk             {a} went up like the rent and came down like the landlord.
  dunk             Don't look up, don't look down, {a} just rang the bell for the whole damn town.
  dunk             Rattle, shake, for goodness' sake, {a} gave the rim a bellyache.

  oop              {b} threw it at the sky. {a} was living there.
  oop              {b} threw it up, {a} threw it down, hottest delivery this side of town.
  oop              {b} to {a}, no signature needed.

  poster           {a} right over {b}! Don't help {b} up, I'm still billing.
  poster           {b} jumped. WHY did {b} jump? Nobody told {b} to jump.
  poster           {b}, do you want that as a print, or for the whole wall?
  poster           {a} took {b} up there and left {b} up there.
  poster           Up the wall, over it all, {a} got the bucket, {b} got the fall.
  poster           {b} jumped high, {a} jumped higher, and that's how {b} became a flyer.
  poster           {b} asked for a picture with {a}. That's the picture.
  poster           Frame it, name it, {b} can't explain it, {a} drew the poster and {b} became it.

  ankles           {b} bit on that so hard I heard the teeth.
  ankles           {a} went left. {b} went to bed.
  ankles           Nobody touched {b}! Nobody! I was standing right here!
  ankles           Get {b} a blanket. {b} is staying the night.
  ankles           Left, right, goodnight. {b} on the deck and {a} out of sight.
  ankles           {a} asked a question and {b} fell over thinking about it.
  ankles           {a} said hop. {b} said stop. Then the whole block heard {b} drop.
  ankles           Left! (Left!) Right! (Right!) {b}! (GOODNIGHT!)
  ankles           {a} hit the brakes. {b} hit the floor.
  ankles           Shimmy, shake, make no mistake, {b} hit the deck like a birthday cake.

  block            {a} said no. Not "no thank you". No.
  block            {b} asked for two. {a} said boo.
  block            {b} brought that in here like {a} wasn't home.
  block            {a} read it, laughed at it and filed it under garbage.
  block            Return policy: {a}. No receipt, no bucket.
  block            {b} went up strong. {a} said wrong. Get that back where it belongs.
  block            Knock knock! (Who's there?) {b}! (Nobody's home!)
  block            Up to the rack, {a} sent it back, {b} can pick it up by the railroad track.
  block            No way, not today, {a} sent it back where the pigeons play.
  block            {b} said please, {a} said freeze, {b} got nothing but the breeze.

  steal            {a} took it, and {b} said thank you.
  steal            {b}, you're missing something. Round. Orange. Very important.
  steal            {b} HAD the ball. That's the whole story. Had.
  steal            {b} is still dribbling. Nobody has the heart to say it.
  steal            {a} took that off {b} like a coat at the door.
  steal            Pick it, flick it, {a} got the rock and {b} got the ticket.
  steal            Yours! (Yours!) Mine! (Mine!) {a} cut right to the front of the line!
  steal            Now you see it, now you don't. Give it back? {a} won't.

  brick            {b} with the brick. The city can't build, but {b} can.
  brick            That was a brick. I'd know. I've had landlords.
  brick            {b} aimed at the rim, in the sense that the rim got hurt.
  brick            CLANK. That's the dinner bell. {b} is still hungry.
  brick            Good look, {b}. Good form. Hell of a brick.
  brick            When I say brick, y'all say {b}! Brick! ({b}!) Brick! ({b}!)
  brick            The rim heard {b} was shooting and braced for impact.

  air              {b} missed the rim, the net and the point.
  air              {b} shot that, and the rim never heard about it.
  air              We have a report of a missing basketball. Last seen with {b}.
  air              {b} let go of the ball. I'm not calling that a shot.
  air              Airball. Even the wind took a step back.
  air              Didn't hit rim, didn't hit net, {b} ain't found the building yet.

  clank            {b} climbed all the way up there to miss. That's commitment.
  clank            The rim said no, and it didn't even stand up.
  clank            {b} dunked everything except the ball.
  clank            {b} took flight, looked alright, and the rim said: not tonight.
  clank            Went up proud, went up loud, {b} missed a dunk in front of a crowd.
  clank            Big leap, too steep, {b} had a dunk and it didn't keep.
  clank            {b} jumped over everybody except the rim.

  clock            {c} had {n} seconds and a ball. They used the {n} seconds.
  clock            {c} held that ball so long it called me mom.

  poster.n         That's {n} people on posters tonight. I'm out of tape.
  poster.n         {n} posters. Put a rope around this court and charge admission.
  ankles.n         That is {n} pairs of ankles tonight. I'm opening a shop.
  ankles.n         {n} pairs of ankles in the lost and found. Bring ID.
  ankles.n         Pair number {n}. I've run out of little tags to tie on them.
  ankles.n         {n} people have sat down tonight. We only brought two chairs.
  ankles.n         {n} down! (Get UP!) Still down! (Get UP!) Nobody's getting up.
  block.n          That's {n} sent back tonight. The sky wants a returns desk.
  block.n          {n} blocks. I've lived in smaller neighborhoods.
  block.n          {n} blocks. One more and they get a street name.
  block.n          {n} blocks tonight! (Get it OUT!) Who wants another? (Get it OUT!)
  steal.n          {n} steals. Hold on to your snacks, front row.
  steal.n          That's {n} robberies tonight. I'm filing a report.
  brick.n          {n} bricks tonight. One more and we need a building permit.
  brick.n          Brick number {n}. We're putting a door in it Thursday.
  brick.n          {n} bricks. I can see the chimney from here.
  brick.n          {n} bricks in the wall. The pigeons are asking about rent.
  brick.n          That's {n}. Get these people a hard hat and a union.
  brick.n          Brick on brick on brick on brick, that's {n}. This wall's getting thick.

  hot              {a}, {n} in a row. Cut the power to {a}. I still have the number.
  hot              {a} got {n} in a row. Somebody foul {a}. Oh right. No fouls.
  hot              {a} again. {o}, if this is a strike, put up a sign.
  hot              {n} buckets, no misses. {a} is running up a tab in your name.
  hot              {n} in a row, watch {a} go, {o} got a hand up. A little slow.
  hot              That's {n} for {a}. (Count it!) That's rude. (Count it!)
  hot              {a} don't stop, {a} don't quit, {n} in a row and {o} can't handle it.
  hot              {n} and counting, pressure's mounting, {a}'s got the whole damn fence shouting.
  hot              Hands too hot, {a} won't stop, {n} in a row from the same damn spot.
  cold             {b} is oh for the last {n}. It's the rim's word against {b}'s.
  cold             {b} missed {n} straight and is still shooting. Love that. Stop that.
  cold             {n} misses in a row. {b}, the rim filed a complaint. With ME.
  cold             {b} can't buy a bucket, and I've seen the wallet.
  cold             {b}'s cold! (How cold?) {n} straight! (THAT cold!)
  none             {b} hasn't scored tonight. Nice shoes, though.
  none             Still zero for {b}. Did you win a raffle to be here?

  run              {d}–0 run. {o}, raise a hand if you're still playing.
  run              {n} straight. {o}, your estimated waiting time is forever.
  run              {n} straight, and they won't wait. {o} showed up. A little late.
  run              {n} unanswered. {o} let it ring.
  run              {n} to nothing. {o}, the nothing is you.
  lead             {c} took the lead. {o} had it and left it on the bus.
  lead             New leader. I'm changing the locks.
  lead             {o} had it! (Had it!) {o} lost it! (Lost it!) {c}, don't you toss it.
  lead             Tick tock, look at the clock, {c} in front and {o} in shock.
  tie              {s}. Dead even. Nobody's good enough to win yet.
  tie              {s}. Tied up. My extension cord is sweating.
  tie              Neck and neck, check for check, one of these crews is about to wreck.
  back             {c} were {n} down. I'd already packed the mic.
  back             Down {n}, and look at them now. {o}, that sound is footsteps.
  back             {c} came back from {n} down. {o}, y'all left the door open.
  blow             {s}. {o}, I can offer you a payment plan.
  blow             {s}. Call {o} a cab. Call {o} anything. I've called them worse.
  blow             {o}, should I call somebody? A parent? Another crew?
  blow             {s}. {o} came out tonight for the fresh air.
  blow             {s}. {o}, that's not a gap. That's a commute.
  close            {s}. If you need the bathroom, no you don't.
  close            {s}. My aunt has stopped making toast. That's how serious this is.
  close            One bucket in it. Be a hero or be a story.
  dull             I've had hold music with more drama.
  dull             No bucket for a while. I'm going to read the terms and conditions.
  dull             Score already. I'm paid by the scandal.
  dull             Take your time. I bill by the hour.
  dull             I could've been on a date tonight. With this microphone, but still.

  lights           LIGHTS OUT! I didn't do it! For once I did NOT do it!
  lights           {c} on the breaker. Municipal Power sends regrets. It has none.
  lights           Somebody's freezer just quit. Worth it.
  lights           {o}, that's not the dark coming at you. That's {c}.
  lights           Lights go out, {o} in doubt, {c} about to show you what the dark's about.
  lights           {c} pulled the plug. {o}, give your mama a hug.
  snap             Power restored by {a}. Faster than the power company ever did it.
  snap             {a} found the switch! Downtown looked for it for nine years!
  snap             Click, quick, that's the trick, {a} hit the lights and made it stick.
  snap             {o} bought the dark. {a} returned it.
  fire             HEAT WAVE for {c}! Aunt says keep it away from the kitchen!
  fire             Every shot {c} takes tonight comes with a smoke alarm.
  fire             {o}, you smell that? That's your lead.
  fire             Stop, drop, and roll, {o}. Mostly drop.
  fire             Hot in the hand, light in the wrist, {o} got added to the burn list.
  air.up           {c} just canceled gravity. No refund on the gravity.
  air.up           BIG AIR! {o}, your ceiling is their floor!
  air.up           Tower, this is LATE FEE. We've got three in your airspace.
  air.up           {c} up there so long they need a forwarding address.
  air.up           Up past the wire, higher and higher, {o} down here looking for a flyer.
  freeze           DEEP FREEZE! {o}, that's not defense, that's furniture!
  freeze           Nobody move. Thank you, {o}.
  freeze           {o} on ice. Best before yesterday.
  freeze           {c} turned the heat off. I used to take those calls.
  freeze           Cold as a landlord, slow as a line, {o} standing there like a stop sign.
  quake            EARTHQUAKE! That was {c}! Not the subway! {c}!
  quake            {o}, the floor called. It has you now.
  quake            I felt that in the kitchen. There goes the good plate.
  quake            Whole crew down. I'm charging {o} for parking.
  quake            Shake, break, {o} on the ground, pick up your teeth and pass 'em around.
  plug             {a} pulled the plug. {o} hadn't finished!
  plug             Special's canceled. {a} at the door, no refunds.
  plug             {o} paid full price for half a show. Blame {a}.
  plug             {a} said no, end of the show, {o} got a tube and nowhere to go.
  dawn             Lights are back. Count your crew.
  dawn             And we're back. Sorry about the last {n} seconds, {o}.
  dawn             Rise and shine, {o}. That mess is yours.
  dawn             Dark's gone, lights on, {o} got robbed and {c} moved on.

  point            Game point, {c}. {o}, this is your final notice. It's printed in red.
  point            One more for {c}. {o} could use a miracle and a ride home.
  point            One more for {c}. {o}, close your eyes. It's faster.
  point            One more, out the door. {o}, that's all I'm keeping score for.
  both             Win by two. Nobody sits. Nobody breathes on my speaker.
  both             Both of them one bucket away. I've never been this quiet. Enjoy it.
  won              {c}, {s}. {o}, your bill is in the mail. It's long.
  won              That's the game. {o}, you can breathe out now.
  won              {c} kept the court. {o} can keep the excuses.
  won              Paid in full, {c}. {o}, I know where the phone is.
  won              {o}, you may dispute this bill. People have. It's cute.
  won              Good night, {o}. Take your excuses with you, I charge for storage.
  won              {c} won. My aunt wants her cord back. Go home.
  won              Cash only, {o}. Your word bounced in the first minute.
  won              {c} stay, {o} pay, same court, same time, any damn day.
  won              {c} got the crown, shut it down, {o} got the long way back through town.
  won.blow         {s}. {o}, I'd turn that off too.
  won.blow         I've seen outages with more fight than {o}.
  won.blow         {o}, that was a game. You were supposed to play it.
  won.blow         {o}, keep the receipt. It's the only thing you got tonight.
  won.blow         Sweep the floor, lock the door, {o} don't want to hear that score.
  won.close        {s}. {o} will say they nearly had it. I bill for nearly.
  won.close        {c} by a hair. Hair counts, {o}.
  won.close        That was close, {o}. There's a fee for close.
  won.close        One more bucket and {o} could've slept tonight. They won't.
  won.close        By a hair, fair or unfair, {o} was close and I don't care.
  won.back         {o} had it, folded it and handed it over. {c}, sign here.
  won.back         {o} led this game once. I have that in writing.
  won.back         Nobody told {c} it was over. {o}, that was your job.
  won.back         No refunds on a lost lead, {o}. Read the back.
  won.back         {o} had the lead, {o} had speed, {c} had patience. That's all you need.

  name             New rule: {b} is {x} until further notice.
  name             I'm not calling {b} that anymore. It's {x} now.
  name             {b}, sign here. You're {x} for the rest of the night.
  name             Sew it on the shirt: {x}. Goodbye, {b}.
  name             New name, same game. {b} is {x}. Take the fame, take the blame.
  name             Forget {b}. Never heard of {b}. Say hi to {x}.
  name             {b} moved out. {x} lives here now.
  name             Hold up. {b}? No. From tonight that's {x}.
  name             The street voted. {b} is {x}. I counted. I'm the street.
  name             Cross it out, shout it out, {x} is what {b}'s about.
  name             {b} is gone, the name moves on: {x}. Put the jersey on.
  name             Write it big, write it plain: {x}. {b}'s never getting that back again.
  name             Drop the {b}. That's not the one. From now on it's {x}. Done.

  self             Nine years on the complaints line. None of y'all can hurt me.
  self             They told me to say "I understand your frustration". I never did.
  self             I'm called LATE FEE because that's all they ever wrote me.
  self             If this mic cuts out, call Municipal Power. Ask for anybody. Shout.
  self             I could play. I choose to judge.
  self             I don't do autographs. I do invoices.
  self             My aunt says hello. She also says box out.
  self             Is this thing on? It's on. It was a question for {o}.
  self             I've said it before and I'll charge for it again: move your feet.
  self             I don't sing, I don't dance, I just bill you in advance.
  self             LATE FEE, never late, I just sit here and calculate.
  rhyme            Feet like glue, shirt like new, {b} stood still and {a} went through.
  rhyme            Talk is cheap, the bill is steep, {o} on defense half asleep.
  rhyme            Fake it, shake it, make it, break it. {b} had a hand up, {a} said take it.
  rhyme            Round the block and round the clock, {c} got the key and {o} got the lock.
  rhyme            Rent's due, that's on you, {a} wants one and {a} takes two.
  rhyme            Cold feet, cheap seat, {b} got a table and {a} came to eat.
  rhyme            {a} in the lane, {b} in pain, {o} should've come here by an earlier train.
  rhyme            {b} reached high, {a} went by, {b} waved hi and the ball said bye.
  rhyme            Check, check, {a} on deck, {b} got cooked and {o} got the check.
  rhyme            Too much sauce, {b} took a loss, {a} signed the papers and {a} is the boss.
  rhyme            Bucket on the left, bucket on the right, {b}'s been asleep here half the night.
  rhyme            {a} don't ask, {a} don't wait, {a} hit the gas and {b} hit the gate.
  rhyme            {b} talks loud, {a} works proud, say goodnight to the whole damn crowd.
  rhyme            Court's hot, {a} took the shot, {b} gave it all {b} hasn't got.
  rhyme            One for the city, two for the pity, {b}'s defense ain't looking pretty.
  rhyme            Left hand, right hand, {a} in demand, {b} folded up like a lemonade stand.
  rhyme            {o} got plans, {a} got hands, {b} got a seat up there with the fans.
  rhyme            Pay the toll, {a} on a roll, {b} plays D like a traffic pole.
  rhyme            Sun up, sun down, {a} runs this town, {b} came dressed for the lost and found.
  rhyme            One, two, three, {a} got free, {b} is out there guarding a memory.
  rhyme            Say less, what a mess, {b} is looking for {a}'s address.
  rhyme            Cash or check, {b}'s a wreck, {a} just came to collect.
  rhyme            Read the sign, get in line, {a} ate yours and is asking for mine.
  rhyme            Dusk till dawn, game goes on, {b} looked up and {a} was gone.
  rhyme            Zip it, flip it, {a} came to rip it, {b} had a turn and decided to skip it.
  rhyme            Rain on the tin, {a} going in, {o} got a plan and it's wearing thin.
  rhyme            Ring around, hit the ground, {a} makes buckets and {b} makes sound.
  rhyme            Red light, green light, {b} got uptight, {a} came in like a Friday night.
  rhyme            Up high, down low, {b}, too slow, {a} had somewhere better to go.
  rhyme            Same song, all night long, {b} guesses left and {b} guesses wrong.

  court.deepend     A beach ball has more hang time than {o}. And more bounce.
  court.deepend     Sign says no running, no diving, no shoving. Sign never met {c}.
  court.underline   And that's when I told her, listen... never mind. Train.
  court.underline   Another train. Two hundred more people who know about {b}'s jumper.
  court.nineclouds  Watch the edge. The last ball we lost is still falling.
  court.nineclouds  That's a cloud, {b}. You can stop guarding it.
  court.pier        That gull's been at the rim all night. It knows where {b} shoots.
  court.pier        Wind's up. The big wheel is turning, and so is {o}'s stomach.
  court.morro       The grandmother on the third floor says box out. She's right.
  court.morro       There's a kite in that tree with better hands than {b}.
  court.mirage      Fifty-nine cars honked for {c}. The other one's asleep.
  court.mirage      It's all on the big screen, {b}. In color. From three sides.
  court.icebox      It's cold enough tonight that {b} has an excuse.
  court.icebox      The ship in the back is leaving. It saw {o} play.
  court.lantern     There's a cat on stall four with better footwork than {b}.
  court.lantern     Stall nine just sold out. Even the noodles are leaving {o}.
  court.glasshouse  The butterflies left when {b} shot. They'll be back when {b} stops.
  court.glasshouse  Something just bloomed back there. It wasn't {o}.
  court.crown       That's my old window. I used to cry at it. Your turn, {o}.
  court.crown       The whole city's under us, {b}. All of it saw that.

  crew.lifeguards     Three lifeguards and no water. They still blew the whistle at me.
  crew.third-rail     {c} came by train. Three people. Two tickets.
  crew.roof-rats      {c} took forty floors down for this. It's forty back up.
  crew.high-tide      {c}: one floats, one lifts, one yells at machines. All three score.
  crew.kite-club      {c}. They'll cut your string and send you a thank-you card.
  crew.dust-devils    {c} do two shows a night. I've seen both. Keep the day job.
  crew.cold-storage   {c}: one knits, one counts, one hasn't talked since spring.
  crew.midnight-snack {c} fed me before the game. I can still be fair. I won't be.
  crew.nightshade     {c}. Prettiest crew in the city. Don't touch anything.
  crew.kilowatt       {c} cut me off eleven times. I'm completely neutral tonight.

  who.cannonball   {a} holds the city record for the biggest splash. The city sued.
  who.lanes        {a} missed the team by four hundredths. Don't bring it up. I just did.
  who.whistle      {a} hasn't run since the nineties. {a} hasn't had to.
  who.turnstile    {a} owes the city 1,114 train rides. I love {a}.
  who.laststop     {a} walked nine miles of track before this. You took a taxi.
  who.express      That squeak is {a}. It's on purpose. That's the worst part.
  who.express      {a} built that squeak himself. By the time you hear it, you're beat.
  who.antenna      {a} has a radio show. Eleven listeners. I have more cousins.
  who.ledge        {a} learned to dunk by jumping OFF things. Parents, look away.
  who.satellite    {a} is watching this game, two other games, and you.
  who.riptide      {a} got here during my sound check. That's a personal best.
  who.riptide      {a} lives in a van by the sea. The sea keeps trying to move in.
  who.funnelcake   {a} cried at three weddings this week. Wasn't invited to two.
  who.tilt         {a} put a rude word on nineteen machines. Five are about me.
  who.pipa         {a} cuts your kite, then writes you a note. Lovely handwriting. Ice cold.
  who.ladeira      {a} did four hundred steps with a mailbag today. You did a nap.
  who.trovao       {a} leads ninety drummers. {a} is the quiet one.
  who.matinee      {a} reviewed my show once. Two stars. One was for the chair.
  who.midnight     {a} found forty-one wallets and handed in forty. I'm missing one.
  who.midnight     {a} works the late show. You're in it. You don't make it to the end.
  who.tumbleweed   A bird blocked {a} once. We don't laugh about it. We SCREAM.
  who.forklift     The forklift broke, so they hired {a}. Nobody fixed the forklift.
  who.blackice     {a} said a whole word on Tuesday. I was there. I clapped.
  who.zero         {a} writes down every miss. One page. ONE. I hate it.
  who.extraspicy   I ordered level five at {a}'s stall. I woke up on a bench.
  who.bigbatch     {a} asked if I'd eaten. I said yes. Look at the size of this plate.
  who.steam        {a} is on the court. I think. Somebody count again.
  who.thorn        Beat {a} and you get a rose with your name. Four people. EVER.
  who.orchid       {a} gave my hat a four. It was a good hat.
  who.redwood      {a} has a plaque. The rest of you have parking tickets.
  who.breaker      Nine years of phone calls, and every single one was about {a}.
  who.filament     {a} eats lunch on top of a mast. On purpose. With soup.
  who.ohm          {a} moved! Did you see it? It was over there! You missed it!`;
let commentaryValue1 = null;
const commentaryHelper4 = () => commentaryValue1 ??= calloutsHelper4(commentarySource1);
const commentaryTable3 = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const commentaryHelper5 = value => commentaryTable3[value] ?? String(value);
const commentarySettings2 = {
  cannonball: `
    tip      Goggles on. I'm aiming at you.
    tip      Stand back. Further. Keep going.
    tip      Baby pool's that way. You fit.
    score    Splash zone. You were warned.
    score    Splash! You're soaked and I'm bored.
    score    Big man, soft touch. Go cry on it.
    score    You blinked. Now you're swimming.
    deep     Big man, big pool, big range.
    deep     You stayed shallow. I went deep.
    dunk     The rim's crying. You next?
    dunk     CANNONBALL! Right off your head!
    poster   You looked up. Never look up.
    poster   You went UNDER me, {b}. On purpose?
    ankles   Slip, slide, there goes your pride.
    ankles   Wet floor, {b}. You found it.
    block    No floaters in my pool.
    block    Get that back to your shallow end.
    steal    Cute dribble. Big hands. Bye.
    steal    You held it like a wet fish. Mine.
    brick    Your shot needs a lifeguard.
    brick    That shot belly-flopped. I'd know.
    burned   One drop. I'm the whole pool.
    burned   Enjoy that bucket. I brought a flood.
    burned   My flip-flop came off. Both did.
    flat     Floor's warm. I'm staying.
    flat     That splash was me. Still counts.
    stuffed  Who built a wall in my pool?
    stuffed  Nice save. Now save yourself.
    robbed   Sunscreen. Slippery stuff.
    robbed   I was handing it out anyway.
    missed   That's the wind. Big wind.
    yes      Drinks on me! Cooler's full!
    no       My cooler passes better than you.
    no       Who taught you that? A duck?
    up       Cute puddle. Is that your crew?
    up       I've sweated puddles deeper than you.
    up       Splash, dash, take out the trash.
    down     Not losing. Just backing up to jump.
    point    Next bucket pulls the plug.
    point    Last splash. You'll want a towel.
    lights   Night swim. No lifeguards.
    lights   Hear that splash? That was you.
    dark     Who turned off my pool?
    dark     I belly-flop fine in the dark.
    won      Who drained the pool? Me. ME.
    won      Wring your jerseys out. Y'all lost.
    won      Mop that up. That was your crew.
    lost     Run it back. I was only wading.
    lost     That pool was tilted.
    lost     Keep the pool. It's empty anyway.
    back     Big talk for the baby pool.
    back     Say that again. From the deep end.
    back     All mouth, no splash.
    back     All that chatter. Not one splatter.`,
  lanes: `
    tip      On your marks. You're late.
    tip      I clocked you. I needed a calendar.
    tip      Every lane's mine. Pick one to lose.
    score    Blink. That was the whole play.
    score    First step, bye. That's the move.
    score    You're not slow. You're furniture.
    score    I left you at the light. It was green.
    deep     All net. Didn't even wet the rim.
    deep     Open lane. Open mouth. Both yours.
    dunk     Up, down, done. Dry your eyes.
    dunk     Off the high board. On your head.
    poster   You jumped? Looked like sitting, {b}.
    poster   You dove in late, {b}.
    ankles   I went left. You held a meeting.
    ankles   Wrong lane. Wrong pool. Wrong day.
    block    Lane's closed. Swim home.
    block    Lane violation. Get out.
    steal    Your handle's got a speed limit.
    steal    False start. My ball.
    brick    You missed by a whole pool length.
    brick    Disqualified. Get your towel.
    burned   Go on, celebrate. I'm already back.
    burned   Nice finish. Now do it at my speed.
    burned   You got a step. I GAVE you a step.
    flat     My starting block slipped.
    flat     I'm down. You're still behind me.
    stuffed  Fine, block it. Now catch me.
    stuffed  Good hand. Now race me for it.
    robbed   Go ahead, run. I LOVE when they run.
    robbed   Wet hands. Check the film.
    missed   Rushed it. I'm allergic to waiting.
    yes      THAT'S my relay team.
    no       I ran all that way for THAT pass?
    up       Breathe. Then try some defense.
    up       I'm lapping you. Keep right.
    up       I fly by. You wave bye.
    down     Good. I like to give a head start.
    point    Last lap. You're not on it.
    point    Final length. You can float now.
    lights   I know this lane blind.
    lights   Felt a breeze? That was me, twice.
    dark     Still faster than you. In the dark.
    dark     Lights out? I swim at five a.m.
    won      That wasn't a race. I was alone.
    won      You can stop your watch. I did.
    won      I'd shake hands. You're a lap back.
    lost     Show me the photo finish.
    lost     Again. Right now. Don't sit down.
    lost     You false-started. I saw it.
    back     You done? I got bored halfway.
    back     Save it. You'll need the air.
    back     Talk faster. You do that slow too.
    back     Nice rhyme. Slow time. Lane's mine.`,
  whistle: `
    tip      My court. My rules. Your problem.
    tip      Rule one: I'm right. Rule two: sit.
    tip      No running. Unless I'm behind you.
    score    Walked the whole way. You ran.
    score    Old man strength. You felt that.
    score    Sit down before you get sat down.
    score    I've rescued better than you.
    deep     That shot's older than you, kid.
    deep     In flip-flops. What's your excuse?
    dunk     Nobody tell my knees.
    dunk     Old school. You just got enrolled.
    poster   Down you go, {b}. That's rule three.
    poster   Nobody told you to get up, {b}.
    ankles   What did I say about running?
    ankles   No diving. You saw the sign.
    block    Grown folks only. Get that out.
    block    Out. Go think about what you did.
    steal    Confiscated. You had your turn.
    steal    You'll get it back in September.
    brick    Roping your jumper off. For safety.
    brick    Your jumper's in the lost and found.
    burned   Kids get one bucket. That was it.
    burned   That's a travel in every decade.
    burned   I blinked. First time since June.
    flat     This is why we don't run.
    flat     I'm not down. I'm inspecting.
    stuffed  Careful. I've banned folks for less.
    stuffed  No call? I AM the whistle.
    robbed   Bring that back or I call your mama.
    robbed   That's theft, kid. You're banned.
    missed   That rim's been crooked since May.
    missed   I meant to do that. Write it down.
    yes      Extra hour of pool for you.
    no       Bench. Ten minutes. Dry off.
    no       That pass is banned. For life.
    up       You're sweating. I'm supervising.
    up       Slow down. Losing ain't a race.
    up       Sit down, cool down, shut down.
    down     I own socks older than this lead.
    down     I've had lunches longer than this.
    point    Last call. Get your towel.
    lights   Lights are off. The rules aren't.
    lights   Pool's mine after dark. Get out.
    dark     Who did that? You're ALL banned.
    dark     I've got a flashlight and a list.
    won      Closing time. You mop.
    won      Go home. Tell them an old man did it.
    won      You lost. Now stack the chairs.
    lost     Fine. No running to the showers.
    lost     I'll want that in writing.
    lost     Y'all win. Now get out of my pool.
    back     Cute. Who's picking you up after?
    back     Raise your hand before you talk.
    back     Lower your voice. And your hopes.
    back     Loose lip, quick trip. Don't slip.`,
  turnstile: `
    tip      Nice crew. Which one's the door?
    tip      Every gate opens. You're a gate.
    tip      I don't pay. You will.
    score    Right through you. Didn't even beep.
    score    I got the handles. You're the door.
    score    You can't stop me. The city can't.
    score    Another free one. You should charge.
    deep     Shot that from two stops back.
    deep     You left the gate open out here.
    dunk     Over the top. No ticket. No sorry.
    dunk     I jump gates. You're shorter.
    poster   You ARE the turnstile.
    poster   Stand clear, {b}. I'm coming over.
    ankles   You got walked through.
    ankles   Spun you like a subway gate.
    block    No ticket, no bucket.
    block    Exit's that way. So is your shot.
    steal    Swiped.
    steal    Turnover at the turnstile.
    brick    Card declined.
    brick    Swipe it again. Slower.
    burned   One? I've skipped bigger bills.
    burned   Okay, you snuck one. Respect. Once.
    burned   That one's free. So are my trains.
    flat     I always go under. It's a habit.
    flat     Okay. That gate had hands.
    stuffed  Since when do we have guards?
    stuffed  You checked my ticket? Rude.
    robbed   That's a fine. I don't pay those.
    robbed   Hey! That's how I do it!
    missed   Machine's broken. Kick it.
    yes      Ride's on me. No it isn't.
    no       I want a refund on that pass.
    no       You paid full price for that?
    up       You're a door. I like doors.
    up       Your defense says PUSH on it.
    up       No wait, no gate. You're late.
    down     I've outrun bigger debts.
    point    One more bucket. Y'all pay the fare.
    point    One more. You can keep the change.
    lights   No lights, no cameras, no fare.
    lights   Lights out. Every gate's open.
    dark     Fine. I didn't pay for light either.
    dark     Dark's fine. I came in the back.
    won      Cost me nothing. Cost you the game.
    won      Free ride. Front seat. You drove.
    won      Don't get up. I'm leaving.
    lost     Put it on my tab.
    lost     I didn't pay to see that either.
    lost     You got in for free too, huh?
    back     I don't pay for rides or attention.
    back     Keep talking. I'm already past you.
    back     Free advice: shut it. No charge.
    back     Talk's cheap. Fare's steep. Beep.`,
  laststop: `
    tip      Hear that humming? That's for you.
    tip      Stand clear of the big man.
    tip      Take a seat. You're not going far.
    score    This is your stop.
    score    You can't move me. Bring tools.
    score    You don't guard me. You wait for me.
    score    Not your lane. My track.
    deep     From the next station. Still cash.
    deep     You gave me the whole platform.
    dunk     Everybody off.
    dunk     Train's in. You're the platform.
    poster   You stood over the yellow line.
    poster   Don't stand there next time, {b}.
    ankles   Watch your step. Too late.
    ankles   That's a crossing. You got crossed.
    block    No service for you on this line.
    block    I get stops. It's in the name.
    steal    You left this on the seat.
    steal    Unattended. I took it.
    brick    That's not a shot. That's a noise.
    brick    Your shot never made the platform.
    burned   That one got by. Lane's closed now.
    burned   I'm not mad. I'm on my way.
    burned   You're early. It won't last.
    flat     It's quiet down here. I like it.
    flat     Track inspection. Looks good.
    stuffed  Emergency brake. Cute. Once.
    stuffed  You held my train. I'll remember.
    robbed   Delayed. Not canceled.
    robbed   Put that back. I'm asking once.
    missed   Signal trouble.
    yes      On time. I like on time.
    no       I walk nine miles. You can't jog?
    no       You missed your stop. And me.
    up       Nine miles a night. You're a hallway.
    up       Doors are closing. On you.
    up       Slow train. Big pain. Same lane.
    down     Long line. We'll get there.
    point    Final stop. Take your things.
    lights   I work in the dark.
    lights   Can't see me? Listen for the hum.
    dark     I know every bolt in this dark.
    dark     You turned my office lights off.
    won      Service has ended. You're walking.
    won      Three of y'all. Barely a bump.
    won      End of the line. Y'all get off here.
    lost     Mm. I'll walk it off.
    lost     Next train's a better one.
    lost     You ride. I walk. See you at five.
    back     You finished? Good. Stand aside.
    back     You echo. Empty things do.
    back     I've heard brakes say it better.
    back     You yap. I clap. Mind the gap.`,
  express: `
    tip      Let me hear your engine. Oh no.
    tip      I see your problem. It's you.
    tip      I built my wheels. Yours came used.
    score    You owe me parts and labor.
    score    Squeak, squeak, bucket.
    score    I fix things. Broke your defense.
    score    One gear. That's all you've got.
    score    I fix it, I flick it, you brick it.
    deep     From the shop across the street.
    deep     You left the garage open.
    dunk     Installed. That ain't coming loose.
    dunk     I hung that. You hold the level.
    poster   You're a write-off, {b}.
    poster   Crash test, {b}. You failed.
    ankles   Your suspension's gone.
    ankles   That's two flat tires.
    ankles   I braked. You didn't.
    block    You failed inspection.
    block    I can't fix that. You keep it.
    block    Clamps. Nice and tight.
    steal    You weren't using it right.
    steal    You were breaking it. I'll hold it.
    brick    That jumper's leaking oil.
    brick    Your form's held together with tape.
    burned   You rattle when you do that.
    burned   That's luck with a loose bolt.
    burned   You got one. I've got a toolbox.
    flat     Floor's fine. Checked it with my face.
    flat     Dropped a bolt. Found it.
    stuffed  Who signed off on that?
    stuffed  You'll get my bill for that.
    robbed   Bring it back with a full tank.
    robbed   You didn't sign for that.
    missed   Bad part. I'll send it back.
    yes      Listen to that. Purrs.
    no       Shopping carts corner better.
    no       That pass needs a recall.
    up       That squeak? That's me leaving.
    up       Your whole crew needs a jump start.
    down     I've fixed worse with tape.
    point    One bolt left.
    point    One more turn and you're fixed.
    lights   Runs fine without headlights.
    lights   You hear a squeak? Say good night.
    dark     Who touched the wiring?
    dark     I work by ear. Yours are ringing.
    won      Total loss. I'll call you a tow.
    won      That'll be everything you've got.
    won      Ain't no parts for a game like yours.
    lost     Needs work. See you Monday.
    lost     I've rebuilt worse from scrap.
    lost     You got lucky parts. Keep them.
    back     That rattle? That's your confidence.
    back     They make mufflers for that.
    back     You're overheating. Pull over.
    back     All rev, no go. Call a tow.`,
  antenna: `
    tip      Caller, you're on the air. Cry slow.
    tip      Tonight's forecast: me. All night.
    tip      Going out live: you, losing.
    score    Turn me up. Turn yourself down.
    score    Scattered defense. Clearing now.
    score    This bucket goes out to {b}.
    score    Same song. You still can't dance.
    deep     Long range, clear signal, all net.
    deep     You were out of range. I wasn't.
    dunk     Breaking news: I broke you.
    dunk     Did you catch that? Everybody did.
    poster   Traffic update: {b} is under me.
    poster   {b}, say hi to all my listeners.
    ankles   We seem to have lost {b}.
    ankles   You froze, {b}. Bad connection.
    block    Your shot's off the air.
    block    Denied. Next caller.
    steal    Stole your set. Playing it louder.
    steal    I sampled your ball. No credit.
    brick    That was on air. ALL air.
    brick    Nobody requested that shot.
    burned   One-hit wonder. Enjoy the week.
    burned   That's the intro. Wait for the drop.
    burned   You broke up. Say that again?
    flat     Back after this short break.
    flat     Live from the floor.
    stuffed  I've been jammed.
    stuffed  Who put you on my channel?
    robbed   Get off my frequency.
    robbed   We interrupt... hey. HEY.
    missed   Technical difficulties.
    yes      Caller one, you're a winner!
    no       Who booked this guest?
    no       That pass was static.
    up       Cold front. That's your offense.
    up       You're the hiss between songs.
    up       Loud, clear, and all in your ear.
    down     It clears up. It always clears up.
    point    One more bucket, then the news.
    point    One more song. You'll hate it.
    lights   Night show. No commercials.
    lights   Radio was made for this. Listen.
    dark     Dead air. I hate dead air.
    dark     You cut the lights, not my mic.
    won      I'm the single. You're the B-side.
    won      That was the news. You were in it.
    won      A minute of silence for {b}.
    lost     That was a repeat. Ignore it.
    lost     We'll edit that out.
    lost     No signal. Did you say you won?
    back     Nice demo. Nobody's playing it.
    back     Thanks for calling. Click.
    back     Let me put you on hold. Forever.
    back     Weak flow. Cheap show. Next, hello?`,
  ledge: `
    tip      Your rim's cute. I look down at it.
    tip      Don't look up. That's my floor.
    tip      Ground floor? Good. You'll stay there.
    score    I've cleared alleys. You're a curb.
    score    You stopped. There was room.
    score    You jump like you're holding bags.
    score    You'd need stairs for that one.
    deep     From two roofs over. You just watched.
    deep     I shoot down at you from here.
    dunk     Gravity works for you. Not for me.
    dunk     I hang up here. You just visit.
    poster   Elevator's broken, {b}. Stay down.
    poster   You're the landing pad, {b}.
    ankles   Long way down, for flat ground.
    ankles   You looked down. Never look down.
    block    No roof access.
    block    My airspace. You need a permit.
    steal    You left it too near the edge.
    steal    You dropped the ball. I drop in.
    brick    Even gravity's embarrassed.
    brick    Short. The rim says bring a ladder.
    burned   Keep the bucket. I own the air.
    burned   Keep the ground. I don't use it.
    burned   You needed a running start for THAT?
    flat     So this is the floor.
    flat     Shortest trip I ever took.
    stuffed  That wall wasn't there yesterday.
    stuffed  You must be standing on something.
    robbed   Enjoy it. It comes down. So do you.
    robbed   It rolled. Low ground does that.
    missed   Rim's too low. Threw me off.
    yes      That had height.
    no       Forty floors of stairs. For that.
    no       You threw that to the basement.
    up       Ain't no elevator. Start climbing.
    up       Y'all live on the ground floor.
    up       You peaked at the tip-off.
    up       I'm up, you're stuck. Tough luck.
    down     Up is the only way I know.
    point    Last dunk. Then y'all go home.
    point    One more floor. Not for you.
    lights   You can't see me. You'll hear me land.
    lights   Look up. You can't. Good.
    dark     Don't move. That's how you fall.
    dark     I know every roof by heart. You?
    won      Take the stairs. Think about it.
    won      I can see your house. It looks sad.
    won      See you from the roof. You won't.
    lost     I've fallen further.
    lost     Fine. I'll take the stairs. Today.
    lost     You win. I'm still higher up.
    back     Can't hear you. You're way down there.
    back     Shout louder. Sound has to climb.
    back     Big words from the ground floor.
    back     You talk high. You can't fly. Bye.`,
  satellite: `
    tip      I already saw how this ends.
    tip      Is this the easy court?
    tip      One eye on you. That's plenty.
    score    It's in. You can look now.
    score    You turned the wrong way. Again.
    score    You got lost on a straight line.
    score    I turned my back. It still went in.
    score    Seen it, meant it, already sent it.
    deep     They saw that one from space.
    deep     You looked away. I didn't.
    dunk     Eyes closed. Still on your head.
    dunk     You missed it. I'll send a photo.
    poster   Smile, {b}. I've got three angles.
    poster   I saw it coming. You didn't, {b}.
    ankles   You're facing the wrong court.
    ankles   You guarded my shadow. Great work.
    block    Saw that coming on Tuesday.
    block    You told me with your eyes.
    steal    I read that pass from the bus.
    steal    You pass with your eyes. Stop it.
    brick    That missed on all three courts.
    brick    Nice shot. Wrong park.
    burned   One bucket. I saw it early. Yawned.
    burned   Saw the bucket. Seen better.
    burned   You were the smaller problem.
    flat     Nice stars tonight.
    flat     Different angle. Still ugly.
    stuffed  Blind spot. Didn't know I had one.
    stuffed  You weren't on any of my maps.
    robbed   Saw your hand. Forgot to move.
    robbed   Saw it. Couldn't believe it.
    missed   There's three rims. I picked wrong.
    yes      Good dish. I know dishes.
    no       I see everything but your plan.
    no       You passed to last week.
    up       Headphones are off. I'm ignoring you.
    up       I can see your plan. There ain't one.
    up       You're in my orbit. Going nowhere.
    down     I can see the comeback from here.
    point    I can see your ride home. It's early.
    lights   Dark? I never used the lights.
    lights   You play D like this anyway.
    dark     I see nothing. I HATE nothing.
    dark     Three courts, and you pick mine.
    won      There's an easier court. Go find it.
    won      I saw this Monday. You were sad then.
    won      You were the warm-up. Thanks.
    lost     I missed it. Was it good?
    lost     Saw it all. Except that last part.
    lost     I saw you win. I looked away.
    back     I knew you'd say that. Word for word.
    back     Heard that yesterday. Still weak.
    back     Buffering. Buffering. Nope.
    back     I hear. You're nowhere near. Clear?`,
  riptide: `
    tip      Sorry I'm late. You're losing.
    tip      The water's fine. You won't be.
    tip      Tide's coming in. You're in the way.
    tip      No stress. It's only your record.
    score    Comes in slow. Knocks you flat.
    score    You're washed. Rinse. Repeat.
    score    My parked van plays better D.
    score    Easy bucket. Bring a snorkel.
    deep     That's way past the buoys.
    deep     Empty beach. Where were you?
    dunk     High tide. Move your towel.
    dunk     You built a sandcastle. Bye.
    poster   That wave had your name on it, {b}.
    poster   You went out too deep, {b}.
    ankles   I did nothing. You fell for free.
    ankles   The sea took you. It's not sorry.
    block    Nah. Back to the beach.
    block    You don't get past the wave.
    steal    Ball washed up right here.
    steal    Finders keep. You weep.
    brick    Gulls wouldn't touch your shot.
    brick    That's driftwood.
    burned   One wave. I still own the beach.
    burned   That's a ripple. I'm the wave.
    burned   Good for you. That took all day.
    flat     Floor came in fast today.
    flat     Sand's softer than this.
    stuffed  Wiped out. Happens.
    stuffed  You're a sandbar. I'll go around.
    robbed   It'll float back.
    robbed   That's a current. Don't fight it.
    missed   Wrong wave. Next one's mine.
    yes      That's a wave! Ride it in!
    no       Paddle. PADDLE.
    no       You threw that back in the sea.
    up       No rush. You're sinking alone.
    up       You guard like it's Sunday.
    up       High tide, wide ride. Step aside.
    down     Tide's out. Give it a minute.
    point    Last wave. You're under it.
    point    One more and you're washed up.
    lights   Big waves come at night. Hi.
    lights   Dark water. You go first.
    dark     Who put the sun out?
    dark     The moon's still up. You're not.
    won      Tide took you. It does that.
    won      Walk home wet. Good night.
    won      Loser pushes the van.
    lost     That counted?
    lost     I'll want that back by high tide.
    lost     Nice wave. I've still got the sea.
    back     All that foam. Tiny wave.
    back     Deep. Like a puddle.
    back     Easy. You'll scare the gulls.
    back     You talk, I rock. Tides don't knock.`,
  funnelcake: `
    tip      Step up! Step up! Now step back!
    tip      Three tries! You'll need thirty!
    tip      Step up, big talker! Bring tissues!
    score    Everybody wins! Not you, though!
    score    One bear for me! None for you!
    score    I bend steel! You're a paper straw!
    score    Why aren't you clapping? CLAP!
    deep     From the far railing, my friend!
    deep     You blinked! Strongmen have range!
    dunk     DING! That bell was for you!
    dunk     I bent the rim! You pay half!
    poster   You win! First prize: the floor!
    poster   Smile, {b}! It's a group photo!
    ankles   The funhouse floor got you! HA!
    ankles   Down go the bottles! You too!
    block    This ride's closed, my friend! BYE!
    block    You threw it like a ring! MISSED!
    steal    Which hand is it in? Not YOURS!
    steal    Thank you for your donation!
    brick    So close! You win NOTHING!
    brick    One more try? Only a dollar!
    burned   The first one's always free!
    burned   Lucky ball! Step right up again!
    burned   My mustache was in the way!
    flat     I've dented the floor. Sorry, floor.
    flat     The strongman rests! Applaud!
    stuffed  This game is rigged! I'd know!
    stuffed  You shook my hand up there! Rude!
    robbed   Thief! Win your OWN prize!
    robbed   That was for the children!
    missed   The rim's bent. That was me.
    yes      Beautiful! I may weep!
    no       No prize! No bear! Go sit!
    no       You broke my heart AND the play!
    up       It ain't rigged! You're just bad!
    up       Pay a buck, try your luck, get stuck!
    down     Don't cry, Barnaby. Not yet.
    point    Last swing! Cover your ears!
    lights   Lights out! BOO! Did you scream?
    lights   Ghost train! You're in the front!
    dark     Who bent the lamp? Not me!
    dark     I bend steel! I can't bend DARK!
    won      I always cry at these. Excuse me.
    won      Everybody gets a hug! Line up!
    won      The strongman wins! Now YOU weep!
    lost     Here's your bear. You earned it.
    lost     I'm not crying. The pier is damp.
    lost     You win the big bear! I hate you!
    back     Bravo! Who wrote it? Fire him!
    back     Louder! The cheap seats are bored!
    back     A comedian! We have a clown already!
    back     Loud shout! Weak clout! You're OUT!`,
  tilt: `
    tip      Insert coin! Your turn to lose!
    tip      I've got next. I've got all of them.
    tip      Three lives each. You'll need more.
    score    High score! Don't touch my name!
    score    You're slow! Next player!
    score    You're on the easy setting!
    score    Ding ding ding! You hear me?
    score    Coin in! I win! Go again!
    score    You're a bumper! I bounced off you!
    deep     From WAY out! Eyes shut! HA!
    deep     Nobody's on me! You out of coins?
    dunk     SLAM! Put your name under mine!
    dunk     BONUS BALL! It bounced off YOU!
    poster   Game over, {b}. Initials, please.
    poster   You're a high score, {b}! MINE!
    ankles   I saw your knees go! I SAW them!
    ankles   TILT! You're tilted! LOOK at you!
    block    OUT OF ORDER! That means YOU!
    block    NOPE! Put another coin in! NOPE!
    steal    Yoink! Go cry to the manager!
    steal    You weren't playing this, right?
    brick    Gutter! Want your ticket back?
    brick    Zero! You found the LOW score!
    burned   This machine cheats! I reported it!
    burned   That's your high score! ENJOY IT!
    burned   My button stuck! It STUCK!
    flat     I'm FINE! The floor's broken! FINE!
    flat     You tilted the FLOOR! I felt it!
    stuffed  Who unplugged me?
    stuffed  You shook the machine! FOUL!
    robbed   That was my last quarter!
    robbed   Hands off the glass!
    missed   Flipper's stuck!
    yes      Multiball!
    yes      That's a DIME! I pay in quarters!
    no       Stop mashing the buttons!
    no       My cat plays better! She's ASLEEP!
    up       You're level one! With the sound off!
    up       You blink before you jump! Stop it!
    down     One more coin. I'm due.
    point    Last ball! Nobody lean on it!
    point    One more! Kiss your score goodbye!
    lights   Arcade's dark. Arcade's OPEN.
    lights   Power's out! I still see you LOSE!
    dark     Hey! I was winning on that!
    dark     WHO pulled the plug? WAS IT YOU?
    won      I'm spelling your name with an L!
    won      New high score! Same old you!
    won      Game over! No continues! None!
    lost     It ate my coin. Doesn't count.
    lost     Best of nineteen! I SAID nineteen!
    lost     You CHEATED! Machine, tell them!
    back     BOO! Next level! SKIP! SKIP!
    back     Blah blah blah! INSERT COIN!
    back     Where's your mute button? FOUND it!
    back     Blip, blip! Zip that lip! TILT!`,
  pipa: `
    tip      Fly high. I like it when they fall.
    tip      Wind's up. You're coming down.
    tip      I cut strings for fun. Yours too.
    score    And... snip.
    score    You pulled. I let you.
    score    Hard cut, soft bucket. You float.
    score    Look up. That was yours.
    score    You climb, you shine, I cut the line.
    deep     More line. More line. Two points.
    deep     You let the kite up. Now look up.
    dunk     Little kite. Big fall. Yours.
    dunk     I let you climb. Then I came down.
    poster   Stay down, {b}. I'll send a card.
    poster   You're stuck in the tree, {b}.
    ankles   Tangled? You look tangled.
    ankles   I strung you along. Then I let go.
    block    Cut it while it was climbing.
    block    You can't fly that shot in here.
    steal    Snip. Yours floats to me now.
    steal    Loose handle. Snip. Mine.
    brick    No tail on that. It just spins.
    brick    That shot's on a roof somewhere.
    burned   I was giving you line.
    burned   Let it fly. It comes down.
    burned   Climb, climb. I've got the scissors.
    flat     I've come off roofs. This is fine.
    flat     Came down soft. I always do.
    stuffed  Stuck in a tree.
    stuffed  You cut clean. I'll remember it.
    robbed   You cut me? You cut ME?
    robbed   Okay, cutter. Do it twice.
    missed   Wrong wind.
    yes      Look at it climb.
    no       You let go of the string.
    no       You threw that into the trees.
    up       I'll write you a note. It says bye.
    up       You're at the end of my string.
    down     Let them pull. Let them pull.
    point    Scissors are out.
    point    Hold still. One more snip.
    lights   You can't see the string now.
    lights   You hear a snip? That's you.
    dark     Who cut the big string? Respect.
    dark     You can't cut what you can't see.
    won      Cut you loose. You're welcome.
    won      I'll send your kite home first.
    won      Your kite's down. So's your crew.
    lost     Good cut. Now I need YOUR string.
    lost     Good hands. I'll write you.
    lost     You cut me down. I'll need tape.
    back     Long speech. Short string.
    back     Hot air. My kite loves that.
    back     Talk it up. I'll cut it down.
    back     Talk, talk. Snip, drop. Full stop.`,
  ladeira: `
    tip      You look tired. We haven't started.
    tip      I carried a stove up here. You?
    tip      Sit if you need to. I won't.
    score    Delivered.
    score    Sign here. It says you got beat.
    score    My bag's heavier than your game.
    score    Stairs make legs. You take the bus.
    score    Deep in my bag. It's a mailbag.
    score    Posted you up. Postage due.
    deep     Delivered from the next street.
    deep     You left me a whole landing.
    dunk     Top step. You're the bottom one.
    dunk     Special delivery. You had to duck.
    poster   It said do not bend. I bent it.
    poster   You got stamped, {b}.
    ankles   You missed a step. What step?
    ankles   That was one step. ONE.
    block    No such address. Back to you.
    block    You didn't climb high enough.
    steal    This was addressed to me.
    steal    I'll sign for that.
    brick    Your shot came back. No address.
    brick    You mailed that to the wrong town.
    burned   That's one. I climb four hundred.
    burned   Rest now. I don't.
    burned   Enjoy it. It's flat here.
    flat     First sit-down since five a.m.
    flat     Missed a step. After nine years.
    stuffed  There's a dog on the stairs.
    stuffed  You don't get to refuse mail.
    robbed   That was registered mail!
    robbed   You can't even carry it right.
    missed   Nobody home. I'll try again.
    yes      First class.
    no       Lift your feet. LIFT them.
    no       You sent that to the wrong hill.
    up       Winded? This court is flat.
    up       I've had stairs tougher than you.
    up       Uphill, no chill. You stand still.
    down     Halfway up is where people quit.
    point    One more bucket. Sign here.
    point    One more letter. It's for you.
    lights   I climb before the sun does.
    lights   You lost? Follow the stairs down.
    dark     I deliver in the dark too.
    dark     I know these steps. You'll trip.
    won      All downhill for you now.
    won      You were my day off. Thanks.
    won      Mail's at six. So's your rematch.
    lost     Again. From the bottom step.
    lost     I'll run it off. All four hundred.
    lost     You win. Carry my bag, then.
    back     Save that breath. You'll need it.
    back     Write it down. I'll lose it for you.
    back     I've carried longer postcards.
    back     You post. You boast. You're ghost.`,
  trovao: `
    tip      On four. No. On MY four.
    tip      You hear that? That's your exit.
    tip      Ninety of us practice. You three?
    score    Hear that drop? That was your crew!
    score    One, two, you're late!
    score    You play D like a school band.
    score    You got beat. ON the beat.
    score    Kick, snare, you weren't there!
    deep     They heard that on the next hill!
    deep     You gave me a whole bar of rest!
    dunk     BOOM! Feel that in your teeth?
    dunk     CRASH! That's you in the middle!
    poster   You were the drum!
    poster   Hear that, {b}? That's your solo!
    ankles   You danced! Badly! But you danced!
    ankles   You lost the beat AND your feet!
    block    Wrong note! Get it OUT!
    block    Not your solo!
    steal    You dribble off beat! Give me that!
    steal    My beat now. Try to keep up.
    brick    I teach children. You were flat.
    brick    Who gave you a ball? WHO?
    burned   Noise! I know noise from music!
    burned   Lucky bucket! Wrong beat! WRONG!
    burned   Off the beat! And it counts?
    flat     That's the cymbal. Happens.
    flat     I felt that in the big drum.
    stuffed  You put your hand through my drum!
    stuffed  You came in early! Again!
    robbed   I dropped one beat. ONE.
    robbed   Give it back before the chorus!
    missed   Good rhythm. Bad ending.
    yes      Again! Louder!
    no       Tuesday. Recorder class. You too.
    no       You rushed it! ALWAYS rushing!
    up       Ninety drums, and you brought spoons.
    up       Clap for me. No. LOUDER.
    down     It goes quiet before the big one.
    point    Last bar. You can hum along.
    point    One more beat. Then you're beat.
    lights   Thunder likes the dark.
    lights   Now you dance to MY drum!
    dark     Follow my foot! Keep time!
    dark     You can't turn off the DRUM!
    won      And... stop. THAT is an ending.
    won      LOUD? You got the quiet version.
    won      Go home. Practice. Come back loud.
    lost     Good song. Wrong singer.
    lost     Fine. Teach me that song.
    lost     You kept time. I hate that.
    back     Good lyrics. No rhythm.
    back     Say it again. On the beat this time.
    back     Too fast. Breathe. Now be quiet.
    back     Boom, bap! Weak rap! I clap back!`,
  matinee: `
    tip      Doors are open. Close your mouth.
    tip      Spoiler: you lose. Sit down.
    tip      You're the short before the film.
    score    Same scene all week. You still lose.
    score    You're an extra, {b}. Stand there.
    score    Backdoor cut. I never yelled it.
    score    You want take two? I need one.
    deep     From the back row. With popcorn.
    deep     You stayed in your seat. Good.
    dunk     Big finish. A bit much, honestly.
    dunk     You'll see that again. In slow-mo.
    poster   You were great as the floor.
    poster   You're on the poster. Bottom row.
    ankles   Strong fall. Weak plot.
    ankles   Call your stunt double.
    block    Cut.
    block    That scene's cut. So are you.
    steal    Recast. I'm playing you now.
    steal    Thank you. I'll take it from here.
    brick    One star. For the wind.
    brick    That shot won't make your trailer.
    burned   Cheap bucket. No sequel.
    burned   Overacted.
    burned   Nobody paid to see YOU.
    flat     I do my own stunts.
    flat     Leave it in. It's honest.
    stuffed  Who sits in front of me in a hat?
    stuffed  You're blocking the screen. Sit.
    robbed   You stole my scene. Sequel's mine.
    robbed   That prop was mine.
    missed   The projector jumped.
    yes      Hold for applause.
    yes      Nice screen. I'd show a film on it.
    no       The cactus acts better than you.
    no       Your audition's over.
    up       That's your whole film? That's it?
    up       Phones off. Eyes on me.
    up       Act one: I won. Act two: you're done.
    down     Slow first act. Wait for it.
    point    Last reel. You don't make it.
    lights   Shh. It's starting.
    lights   Lights down. You're in my seat.
    dark     This is my sister's shift.
    dark     I dim the lights here. Not you.
    won      The end. Take your trash.
    won      Roll credits. You're not in them.
    won      The reviews are in. You're out.
    lost     I'd have ended it differently.
    lost     Terrible ending. Who wrote this?
    lost     I'm giving you one star. Barely.
    back     I'd cut that scene.
    back     Good trailer. Bad film.
    back     Who wrote that? Write them out.
    back     Weak script. You tripped. Clipped.`,
  midnight: `
    tip      Hope you packed your pajamas.
    tip      It gets dark. Then it gets me.
    tip      Which twin am I? Wrong.
    score    You slept on me. So sleep.
    score    Yawn. Was that your best guy?
    score    Night-night. That's a bucket.
    score    You'll notice in the morning.
    score    Midnight. Moonlight. Goodnight.
    deep     From the parking lot. Lights off.
    deep     You fell asleep at the wheel.
    dunk     Past your bedtime.
    dunk     Lullaby's over. So are you.
    poster   Sleep tight, {b}.
    poster   You looked tired, {b}. Lie down.
    ankles   You dropped something. You.
    ankles   I took your ankles AND your change.
    ankles   Night fell. So did you.
    block    That shot's past curfew.
    block    You're not on the night list.
    steal    You dozed off. Mine now.
    steal    Wakey wakey. Where's your ball?
    brick    Your shot's sleepwalking. Wake it.
    brick    Shh. People are sleeping.
    burned   That's a nice dream. Enjoy it.
    burned   Go ahead. The night's mine anyway.
    burned   Cute. The late show's mine.
    flat     I'm not down. I'm under your bed.
    flat     Cold floor. Colder plans.
    stuffed  Sleep well. I come back at two.
    stuffed  You're up late. That's new.
    robbed   Enjoy it. You have to sleep someday.
    robbed   Quiet hands. I almost liked it.
    missed   Nobody's awake. Doesn't count.
    yes      That'll keep them up tonight.
    no       My sister warned me about you.
    no       You sleepwalked through that.
    up       It's midnight. You're a pumpkin.
    up       Your defense is snoring. Shh.
    down     I get better after twelve.
    point    One more. Then I lock up.
    point    One more page. Then you sleep.
    lights   Finally. Working conditions.
    lights   You wanted a night-light? Hell no.
    dark     Someone's better at this than me.
    dark     You think THIS is dark?
    won      Go home. Your mama left a light on.
    won      Sweet dreams. You'll see me there.
    won      I put three babies to bed tonight.
    lost     You won the night. I own the rest.
    lost     Rematch at three. A.M.
    back     Nice bedtime story. I'm yawning.
    back     Shh. You'll wake your bench.
    back     Say it to the pillow.
    back     You yawn. I'm gone. See you at dawn.`,
  tumbleweed: `
    tip      I left the truck running for you.
    tip      Drove all night for this? For you?
    tip      Long road. Short game.
    score    Wide load. You're the road.
    score    Left hand. You knew. Still left.
    score    My TRUCK beats you off the dribble.
    score    Merge. Merge. MERGE. Too late.
    score    I pull up. You pull over.
    deep     That one crossed a state line.
    deep     You want directions? It went in.
    dunk     Forty tons, no brakes.
    dunk     I honked. You stood there.
    poster   You'll be in my grille till June.
    poster   You're on my bumper now, {b}.
    ankles   You took the exit. I didn't.
    ankles   You missed your turn. By a county.
    block    Low bridge.
    block    You're in my lane. Back it up.
    steal    Fell off the back of a truck.
    steal    I'll haul that ball for you.
    brick    Hay bales have more touch than you.
    brick    Your shot took the wrong exit.
    burned   Didn't see you in the mirror.
    burned   Go on, pass me. I've got all night.
    burned   That's one bucket. I drive all night.
    flat     Pulled over for a nap.
    flat     Parked. Badly.
    stuffed  Only a bird ever did that before.
    stuffed  Roadblock. I'll drive around you.
    robbed   Load shifted.
    robbed   Well. There goes the cargo.
    missed   Crosswind.
    yes      That's worth a honk. HONK.
    no       Who taught you to back up?
    no       You signaled left and threw right.
    up       You're a speed bump with shoes.
    up       That ain't D. That's a rest stop.
    up       Big wheels, no deals. How's it feel?
    down     I've been lost longer than this.
    point    Next exit: yours.
    point    One more mile. You're on empty.
    lights   High beams off. Hold on.
    lights   Long dark road. You're walking.
    dark     Who forgot the light bill? Damn.
    won      Shut the gate. Truck's getting cold.
    won      You'll hear that horn in your sleep.
    won      My engine's warm. You never were.
    lost     Long drive home. One song.
    lost     Road's long. I'll see you on it.
    lost     You passed me. I've got the miles.
    back     Bugs on my windshield say more.
    back     You honk a lot for a small car.
    back     I've had flats with more air.
    back     Big horn. No load. Off my road.`,
  forklift: `
    tip      Good evening. Sorry in advance.
    tip      I brought mittens. You'll want them.
    tip      After you. No, really. Go.
    score    Excuse me. Thank you.
    score    I'll just put this here.
    score    Pardon me. You were in my bucket.
    score    Excuse the mess. That was you.
    score    Beep. Beep. Beep. Backing up.
    deep     Oh good. It reached.
    deep     You were so far away. I waved.
    dunk     Heavy item. Lift with the legs.
    dunk     Top shelf. Watch your head.
    poster   So sorry. Were you using that spot?
    poster   You're under the pallet, {b}.
    ankles   Careful. Someone just mopped.
    ankles   You tipped over. I'll get a strap.
    block    No, thank you.
    block    We don't accept those here.
    steal    I'll carry that for you.
    steal    You looked like you needed help.
    brick    Damaged goods, that one.
    brick    Bless you. What was that?
    burned   After you. I insist.
    burned   That was very good. Stop it.
    burned   Please don't get used to that.
    flat     I've set myself down carefully.
    flat     I appear to be shelved.
    stuffed  Well. That was rude.
    stuffed  I'd like to speak to you. Later.
    robbed   You could have asked.
    robbed   I'd have lifted it down for you.
    missed   Wrong shelf.
    yes      I'll knit you something.
    no       No hat for you.
    no       You may keep that one.
    up       I boxed you out. And labeled you.
    up       Watch your back. And your front.
    up       Pick it up, stack it up, pack it up.
    down     I've lifted worse than this.
    point    One more pallet.
    point    One more. Then tea. None for you.
    lights   Watch your heads. I can't see them.
    lights   Don't move. I'm stacking you.
    dark     Dark again. Must be a weekday.
    dark     Thank you. It was a bit bright.
    won      Well played. I'm being polite.
    won      I'll get the door. You first.
    won      Good game. You dropped yours.
    lost     Well played. I'll knit angry.
    lost     I was being polite. That's over.
    lost     You earned it. I don't like it.
    back     That was very brave of you.
    back     Such a temper. Would a hat help?
    back     Good. Let it out. Now move.
    back     My, my. So spry. Do try. Goodbye.`,
  blackice: `
    tip      ...
    tip      No.
    tip      (looks at your shoes)
    score    Gone.
    score    Too late.
    score    Look down.
    deep     Far enough.
    deep     Cold.
    dunk     Down.
    dunk     Sit.
    poster   Stay.
    poster   Splat.
    ankles   Slippery.
    ankles   Careful.
    block    No.
    block    Nope.
    steal    Thanks.
    steal    Empty hands.
    brick    Ha.
    brick    Loud, though.
    burned   Hm.
    burned   Once.
    burned   Cute.
    flat     Achoo.
    flat     Ow.
    stuffed  Noted.
    stuffed  Hm. Fine.
    robbed   Rude.
    robbed   Mine.
    missed   Shh.
    missed   So?
    yes      (nods)
    yes      (one clap)
    no       (stares)
    no       (sighs)
    up       You talk. I win.
    up       Cold?
    down     Wait.
    down     Later.
    point    One.
    point    Nearly.
    lights   Better.
    lights   Cozy.
    dark     Who?
    dark     Same.
    won      Bye.
    won      Easy.
    won      Good night.
    lost     I said nothing.
    lost     Again.
    lost     Enjoy.
    back     ...Done?
    back     And?
    back     (yawns)
    back     Chill. Sit still.`,
  zero: `
    tip      Your chances: four percent. Generous.
    tip      I did the math. Go home.
    tip      Your odds are on the thermometer.
    score    It went in.
    score    That's data. You're just noise.
    score    You're a rounding error.
    score    You contested it. No effect.
    deep     Distance: irrelevant.
    deep     You measured wrong. I didn't.
    dunk     Statistically, yes.
    dunk     You were below average. Literally.
    poster   You were in the way. Noted.
    poster   Your jump height: insufficient.
    ankles   Friction is low today.
    ankles   You're at zero degrees. Flat.
    block    That had no chance. I measured.
    block    Your odds were one in nine. Were.
    steal    You weren't holding it.
    steal    Your handle: poor. Ball: mine.
    brick    What was the target? For my notes.
    brick    Your misses need their own notebook.
    burned   That's within the margin.
    burned   One bucket. No pattern.
    burned   One sample proves nothing.
    flat     The floor is minus six.
    flat     Measured the floor. With my back.
    stuffed  Unlikely. It happened.
    stuffed  You'll regress to the mean.
    robbed   An error. Not mine.
    robbed   Wind. I'll note the direction.
    missed   That was the outlier.
    yes      Acceptable.
    no       I'm writing that down.
    no       You're why I keep a notebook.
    up       Cold fact: you cracked.
    up       Your average needs a blanket.
    up       I count. You don't.
    down     It was colder in March.
    point    One remains.
    point    One more. You do the math.
    lights   I don't need to see it go in.
    lights   You have no data now. I do.
    dark     Visibility poor. Aim fine.
    won      Final score: expected.
    won      I've rounded you down.
    won      You will not be in the report.
    lost     Small sample. Run it back.
    lost     I'll check the instruments.
    lost     Congratulations. Show your work.
    back     Noted. Under fiction.
    back     Source?
    back     Many words. Zero data.
    back     You debate. I calculate. Too late.`,
  extraspicy: `
    tip      Pick a number too late it's a ten
    tip      Smell that that's your defense burning
    tip      I put chili in the ball don't ask
    score    Hot pan hot pan move move move
    score    Order up who's next who's crying
    score    You ordered the heat now eat it
    score    Table nine's crying that's you
    score    Big shot hot shot now you're not
    deep     Extra sauce all the way over there
    deep     Heat check okay that's too hot
    deep     You backed off why it's only fire
    dunk     Level six don't touch your eyes
    dunk     Heads up hot pot on your head
    poster   Call your mother {b} go on call her
    poster   You put your face in the pot {b}
    ankles   Floor's too hot for you I know
    ankles   You slipped on my sauce not sorry
    block    Kitchen's closed for you just you
    block    No no no you didn't say please
    steal    Mine now what else you got quick
    steal    You weren't eating that were you
    brick    You call that hot that's so mild
    brick    Nobody ordered that nobody
    burned   One bite that's all you get one bite
    burned   Damn okay have one it's a sample
    burned   I dropped a dumpling okay it happens
    flat     Slipped in my own sauce
    flat     Floor's clean I mopped it myself
    stuffed  Rude you didn't even taste it
    stuffed  You put your thumb in my soup
    robbed   Hey that's not paid for!
    robbed   Go on run I know where you sit
    missed   Needs salt give me a second
    yes      Free noodles tell nobody okay
    no       You're on dishes all week go go
    no       You burned the water go sit down
    up       You're sweating I see you sweating
    up       Drink milk it helps drink milk
    down     It's the second bite that hurts
    point    Last call you still hungry
    lights   Flame's on that's all I need
    lights   Can't see can you smell it run
    dark     Who's cooking in the dark not me
    dark     That was my stove you owe me lunch
    won      You didn't even finish your plate
    won      Check please oh wait that's yours
    won      Wipe your eyes wipe the table bye
    lost     Fine you eat free ONCE
    lost     Okay okay okay AGAIN right now
    lost     You cheated no you didn't AGAIN
    back     That's it that's all that's so mild
    back     Cute cute cute now eat your food
    back     Say it with your mouth full go on
    back     All smoke no spice that's not nice`,
  bigbatch: `
    tip      Have you eaten? You'll need it.
    tip      You three look like an appetizer.
    tip      I made soup. You'll cry in it.
    score    Bucket's hot. Grab a spoon.
    score    You full yet? There's more.
    score    You brought a fork to a soup fight.
    score    Eat slow. There's another one.
    deep     From the other kitchen! Ha!
    deep     You left the oven open!
    dunk     Sit down. Dinner's on your head.
    dunk     You're under the pot. It's full.
    poster   You stood under the ladle.
    poster   You jumped into the soup, {b}.
    ankles   You spilled. All over my floor.
    ankles   You slid like butter. On butter.
    block    Not before you wash your hands.
    block    No snacking!
    steal    Finished? I'll take your plate.
    steal    Cookies. Fresh out of your hands.
    brick    You undercooked that shot.
    brick    Pigeons would send your shot back.
    burned   Take it. You looked hungry.
    burned   That's a crumb. I own the bakery.
    burned   You earned a cookie. One.
    flat     I'll lie here and simmer.
    flat     Tell them to start without me.
    stuffed  Who moved my spoon?
    stuffed  You put your hand in my pot?
    robbed   I was saving that!
    robbed   That was for table four!
    missed   Needs another hour.
    yes      Seconds for you. THIRDS.
    yes      What a dish. I'd serve that.
    no       You're on onions tomorrow.
    no       You dropped the whole tray.
    up       I feed two hundred. You're a snack.
    up       Don't fill up on losing.
    up       Grab a seat. Get beat. Let's eat.
    down     Slow cook. Don't lift the lid.
    point    One more spoon. Open wide.
    lights   Lights out. Guess who's dinner.
    lights   Eat in the dark. Don't ask what.
    dark     Nobody move. Hot soup.
    dark     You cook in the dark? I do.
    won      Good game. Now sit down and eat.
    won      I packed you leftovers. Of you.
    won      Y'all wash the dishes. Not me.
    lost     Sore? Soup.
    lost     Next time I bring the big pot.
    lost     You won. Now you do the dishes.
    back     Big mouth. Small plate. Sit.
    back     Hungry people say silly things.
    back     That's nice. Finish your plate.
    back     All sizzle. No steak. Big mistake.`,
  steam: `
    tip      You won't find me later.
    tip      You wanted smoke. I'm steam.
    tip      Watch this spot. Keep watching.
    score    You're guarding my coat.
    score    You got ghosted. In person.
    score    Fine defense. You're hugging air.
    score    I scored. You're still looking.
    score    Here, there, nowhere. Thin air.
    deep     Nobody checked the corner. Nobody.
    deep     You looked left. I'd left.
    dunk     Don't get up.
    dunk     You felt a breeze. That was me.
    poster   You jumped at steam. Hot, right?
    poster   You found me, {b}. Too late.
    ankles   You guarded the steam. I'm over here.
    ankles   You turned around. Wrong again.
    block    We're out of that.
    block    You didn't see me. Nobody does.
    steal    Oh. Was this yours?
    steal    Don't turn around. Too late.
    brick    You missed. I wasn't even there.
    brick    No milk can save that.
    burned   I'd already gone.
    burned   You beat my coat. Congratulations.
    burned   That wasn't me. Look closer.
    flat     Don't mind me. Evaporating.
    flat     The chair was here yesterday.
    stuffed  You found me. That's new.
    stuffed  You'll never find me twice.
    robbed   Keep it. I was done.
    robbed   I'd let go already. Relax.
    missed   Let it cool.
    yes      Good. I was right behind you.
    no       I'd have stood anywhere else.
    no       I was open. You didn't see me.
    up       Still looking? Take a number.
    up       You guard the spot I left. Sweet.
    down     It hasn't even boiled yet.
    point    Finish your tea. You're leaving.
    point    One more. You'll miss it.
    lights   You lost me with the lights ON.
    lights   You couldn't find me before. Now?
    dark     Who's that behind ME?
    dark     You made it easier for me.
    won      You'll see me later. No, you won't.
    won      You lost to a coat.
    won      Good game. I left ten minutes ago.
    lost     I was never here.
    lost     Was I even here? Good.
    lost     You won? I'd left by then.
    back     Who are you talking to? I'm here.
    back     Nice talk. Tell my coat.
    back     I left after the first word.
    back     You talk to my chair. I'm not there.`,
  thorn: `
    tip      Keep off the grass. And off me.
    tip      You're standing on my bulbs. Move.
    tip      I prune everything. You're first.
    score    Pruned.
    score    You guard like a hedge. I trim those.
    score    You're a weed with good shoes.
    score    You're mulch.
    deep     Grew that bucket from way out back.
    deep     You gave me room to grow. Thanks.
    dunk     Straight into the dirt. You too.
    dunk     You're in the shade now. Wilt.
    poster   You'll make good compost, {b}.
    poster   That's you planted, {b}.
    ankles   Watch the rake.
    ankles   You're down there. Pull a weed.
    block    Get the hell out of my flowerbed.
    block    You got pruned. Pick it up.
    steal    Weeds lose things.
    steal    Dug that right out of your hands.
    brick    Nothing grows where you shoot.
    brick    I've shoveled better than you.
    burned   One petal. I've got a whole yard.
    burned   Enjoy it. Frost's coming.
    burned   Pretty shot. Won't last the winter.
    flat     Checking the soil.
    flat     Good soil. Bad view.
    stuffed  That fence won't last. I dig.
    stuffed  You're a root. I pull those.
    robbed   Slugs.
    robbed   Rabbits. It's always rabbits.
    missed   Wrong season.
    yes      That'll bloom.
    no       I've got hedges that help more.
    no       I've seen mulch pass better.
    up       You're growing on me. Like mold.
    up       Soft hands. You ever hold a shovel?
    up       Cut low, lie low, don't grow.
    down     Cut me back. I grow in worse.
    point    Last cut of the season. It's you.
    lights   Now walk into me. Go on.
    lights   You'll step on something. Me.
    dark     Someone's trampling my beds.
    dark     You walk on my tulips, you pay.
    won      I'll plant something where you stood.
    won      I'll rake you up in the morning.
    won      No rose for you. Take a weed.
    lost     You win a rose. I hate this part.
    lost     Rematch. Bring gloves.
    back     I've heard worms with more to say.
    back     That's fertilizer. I'd know.
    back     Weeds rustle too.
    back     You sprout, I root you out. No doubt.`,
  orchid: `
    tip      I've seen your warm-up. My sympathy.
    tip      I've marked you down already.
    tip      Posture: four. Shoes: two.
    score    Note the wrist. Now note yours.
    score    Elegance. Look it up.
    score    Form: ten. Your defense: absent.
    score    Observe. Weep. Applaud.
    deep     Arranged. Not thrown. Like yours.
    deep     You admired it from there. Wise.
    dunk     A little loud. But correct.
    dunk     You may describe that to friends.
    poster   You wilted, {b}.
    poster   Pressed flat, {b}. Like a flower.
    ankles   You fell beautifully. Nine points.
    ankles   You drooped. Minus two.
    block    Your entry is rejected. Next.
    block    Out of my paint. It's still wet.
    steal    You left it alone. Disqualified.
    steal    You were crushing the petals.
    brick    Third place. Of two.
    brick    Pull your jumper out. By the root.
    burned   Tasteless. Effective. Tasteless.
    burned   I'd have marked that down.
    burned   Crude. I gave it a two.
    flat     I meant to sit.
    flat     I'm arranged. Not fallen.
    stuffed  Vulgar.
    stuffed  You touched a petal. How crude.
    robbed   Hands off the exhibits.
    robbed   Gloves first. THEN you touch.
    missed   That was still the warm-up.
    yes      Ribbon.
    no       I made a dahlia cry for less.
    no       You may leave the stage.
    up       Stand up straight while you lose.
    up       You're drooping. Water yourself.
    up       Ten for me. Three for thee.
    down     Judging isn't over.
    point    The envelope, please. Not yours.
    lights   Some of us bloom at night.
    lights   Even unlit, you look untidy.
    dark     I refuse to judge in the dark.
    dark     How convenient for you.
    won      First prize. Obviously.
    won      You may applaud. Quietly.
    won      I've seen better. In the mirror.
    lost     I demand a recount.
    lost     The judges were asleep.
    lost     A win. In those colors. Brave.
    back     The delivery: two. The outfit: one.
    back     Speak up. Or, better, don't.
    back     Nice volume. No content.
    back     Such noise. No poise.`,
  redwood: `
    tip      I was here first.
    tip      I've outlasted better than you.
    tip      You're loud for a sapling.
    score    Slow roots. Big buckets.
    score    You ran past. I stayed. Look.
    score    You bounce off. I've noticed.
    score    I was reaching before you were born.
    deep     I was here before that line was.
    deep     You gave a tree an open shot.
    dunk     Timber.
    dunk     You heard me fall. On you.
    poster   Count my rings on the way down.
    poster   You stood under a tree, {b}.
    ankles   Roots, {b}. Get some.
    ankles   You swayed. I don't.
    block    You're in my shade.
    block    No climbing. That means you.
    steal    You dropped it. Autumn does that.
    steal    Everything lands here in the end.
    brick    Acorns land better than your shot.
    brick    Your brick scared the birds off.
    burned   I've had worse from birds.
    burned   Blink. I'll still be here.
    burned   That's one leaf. I have more.
    flat     If I fall, somebody heard it.
    flat     Give me a century. I'll get up.
    stuffed  Who trimmed me?
    stuffed  One chop. I've had lightning.
    robbed   Take it. I've got time.
    robbed   Squirrel.
    missed   Give it a decade.
    yes      The birds saw that.
    no       I asked for a pass, not a leaf.
    no       You've been alive how long?
    up       I've got moss older than your crew.
    up       That bench is my cousin. Go sit.
    up       I stand. You land. Understand?
    down     I've outlived bigger leads.
    point    One more ring. Then you're sawdust.
    lights   Forests are dark. Come in.
    lights   You walked into a tree. Hi.
    dark     I'll stand. I'm good at it.
    dark     Night is when I grow. You shrink.
    won      Still standing. Where'd you go?
    won      I've seen crews come. And you, go.
    won      You'll grow. I've seen it happen.
    lost     I'll still be here.
    lost     I lose a branch now and then.
    lost     You won a day. I've got centuries.
    back     I'll let you know in a century.
    back     Woodpeckers make better points.
    back     You'll outgrow that. Maybe.
    back     Big bark. No root. How cute.`,
  breaker: `
    tip      I own the key. Both of them.
    tip      I can have you switched off.
    tip      One of us runs this city. Guess.
    score    That comes out of your deposit.
    score    You're behind on rent.
    score    I own the dark. You rent the light.
    score    Every bucket you see, I paid for.
    deep     I reach every street. You just reach.
    deep     You don't own that far out.
    dunk     THAT'S power. You've got candles.
    dunk     You just got a power surge.
    poster   Disconnected, {b}.
    poster   You're grounded, {b}.
    ankles   Your account's been suspended.
    ankles   You blew a fuse, {b}.
    block    Not on my grid. Not you.
    block    You can't afford that height.
    steal    Repossessed. You missed a payment.
    steal    You never owned it. You rented.
    brick    You should pay ME for watching.
    brick    I'd cut the power to that jumper.
    burned   I'll allow it. Once.
    burned   Noted. Your rates just went up.
    burned   That's on your next statement.
    flat     That's a charge. It's on your bill.
    flat     The building moved. I own it.
    stuffed  Do you know who I am?
    stuffed  You'll hear from my lawyers.
    robbed   That'll cost you your hot water.
    robbed   That's theft of service.
    missed   A minor fluctuation.
    yes      You may keep your lights.
    no       I can unplug you too.
    no       You're costing me money.
    up       Ain't your court. Ain't your lights.
    up       Cute crew. Who pays for it?
    up       I own the block, the lock, the clock.
    down     I can end this with one finger.
    point    One switch left. It's yours.
    lights   Damn right that was me.
    lights   No pay, no ray. Good night.
    dark     That's MY switch.
    dark     You touched my switch? MINE?
    won      The key stays here. You don't.
    won      You may go. The lights stay on me.
    won      My roof. My lights. My night.
    lost     Take the key. It sticks.
    lost     Enjoy it. I know where the switch is.
    lost     Take the win. I'll send the bill.
    back     Talk all you want. I own the mic.
    back     Talk is cheap. Power isn't.
    back     I can mute you at the pole.
    back     Big talk, big fee. Payable to me.`,
  filament: `
    tip      You first, then lunch. Okay?
    tip      You looked bigger from up there.
    tip      I like your shoes. They're low.
    score    Was that close? It felt close.
    score    Oh, THAT'S the hoop! Good.
    score    You're very brave, standing there.
    score    Sorry, was somebody guarding me?
    deep     Were you going to come out here?
    deep     About a ladder and a half.
    dunk     I usually wear a harness.
    dunk     Up high! Hi, hi! Oh. Bye.
    dunk     Light work! That's my actual job!
    poster   Sorry! I thought you were lower.
    poster   Oh no, {b}! You were RIGHT there!
    ankles   You should clip on.
    ankles   You fell! I didn't even climb!
    block    Oh! You can't leave that up here.
    block    You can have it back down there!
    steal    Oh! Did you want this? Too late!
    steal    Loose bulb. I'll take it.
    brick    You miss so loud! Did you know?
    brick    You'd want a net under that.
    burned   Aw! You got one! Everybody clap!
    burned   Do that again? I was miles off.
    burned   That was so nice. On purpose?
    flat     Shortest fall I've ever had.
    flat     Oh! I've never seen the floor.
    stuffed  There's never anyone up here.
    stuffed  You came up here? That's so sweet!
    robbed   I'm used to gloves.
    robbed   You could have asked. I share.
    missed   Too close. I need more room.
    yes      Oh, nice! Do the jumpy thing again!
    no       Did you do that on purpose?
    no       You missed so nicely, though.
    up       You all look so small. Still.
    up       Is it this easy because of you?
    down     It's brighter at the top.
    point    Last bulb! Then you can sit down!
    lights   I only changed those this morning.
    lights   I can see in the dark! You can't?
    dark     Who loosened my bulb?
    dark     Oh no! You'll trip over yourself!
    won      Can I go back up now?
    won      That was nice! You all tried so hard.
    won      Look up later! I'll wave at you!
    lost     I never liked it down here.
    lost     Oh. So that's what that's like.
    lost     You won! I'll go tell the pigeons!
    back     Aw, did you practice that?
    back     Ooh, mean! Do another one!
    back     You're funny! Are you losing?
    back     So loud! So proud! Is that allowed?`,
  ohm: `
    tip      Run at me. See what happens.
    tip      You want the paint? I'm the lock.
    tip      You run. I'll be here.
    score    I moved once. You lost twice.
    score    Write that down. You made me move.
    score    I'm a wall. Talk to me like one.
    score    I didn't bend my knees for you.
    deep     Stood here. Shot here. Scored here.
    deep     Room? For a wall? That's on you.
    dunk     I stood up. The rim came along.
    dunk     You made me jump. I'm furious.
    poster   You came to me.
    poster   You ran into a building, {b}.
    ankles   I leaned. You did the rest.
    ankles   You fell off me.
    block    You hit a wall. The wall won.
    block    Resistance. That's what you felt.
    steal    You handed it to a wall. Smart.
    steal    You dribbled into my hand. Thanks.
    brick    The rim's scared of me. Not of you.
    brick    You ran all that way for a brick.
    burned   You went around me. Good choice.
    burned   You found a door. I'm closing it.
    burned   I felt the wind. Damn.
    flat     That counts as a move.
    flat     I'm fine. Check on the floor.
    stuffed  Once. Nobody does that twice.
    stuffed  You blocked a wall. Want a medal?
    robbed   Bring it back before I turn around.
    robbed   Fine. One less thing to hold.
    missed   The rim moved. I didn't.
    yes      I nearly clapped.
    no       Come here so I can be disappointed.
    no       I stood up for THAT?
    up       You're leaning on a building.
    up       You're sweating for both of us.
    up       I stay. You pay. Every day.
    down     Don't make me move.
    point    One more. Nobody past me.
    lights   I wasn't going anywhere.
    lights   You'll find me. Same spot.
    dark     Careful. I'm still standing here.
    dark     Was it light before?
    won      I beat you standing still.
    won      Good. Now nobody talk to me.
    won      Three of you. One of me. Still no.
    lost     You moved me. Tell your kids.
    lost     I'll stand closer next time.
    lost     You won. I'm still not moving.
    back     That's a lot of words.
    back     Say it to the wall. Hi.
    back     I'll answer when I move.
    back     You talk to a block. Take a walk.`
};
const commentarySource2 = `
    tip      Which one of you wants it first?
    tip      Tie your shoes. Tighter.
    tip      I've seen you play. I laughed.
    tip      We can do this quick or loud.
    tip      Your shoes look new. Shame.
    score    All day. Every day. On you.
    score    Is that defense or are you waving?
    score    My spot. This is my spot too.
    score    You need help. You need a LOT of help.
    score    Too slow, no flow, time to go.
    score    Bucket. Don't cry. Okay, cry.
    deep     You left me open? On MY street?
    deep     You backed up. I said thanks.
    deep     I've got your whole street in range.
    dunk     Tell the rim I said sorry. I lied.
    dunk     Loud enough for you?
    dunk     Duck next time. You had time.
    poster   Say cheese, {b}.
    poster   You jumped? With ME?
    poster   You're wallpaper now, {b}.
    ankles   Get up. Your whole block saw that.
    ankles   Get a map. You went nowhere.
    ankles   Left shoe's over there. Go get it.
    block    Did you ask? You didn't ask.
    block    Nah. Nope. Never. Next.
    block    Hell no. Not on this street.
    steal    Your handle's on clearance.
    steal    Good hands. Wrong person.
    steal    Gimme that. You were scared of it.
    brick    Clang. Keep shooting. Please.
    brick    You're building a house out there.
    brick    Next time, you pass. Every time.
    burned   Enjoy it. That was your one.
    burned   Luck. Shoot that again. I dare you.
    burned   That was luck. I'm a habit.
    flat     It was the shoe. It was the SHOE.
    flat     The floor moved first.
    stuffed  That was all ARM.
    stuffed  Okay. Don't do that again.
    stuffed  Lucky hand. Try the other one.
    robbed   I was going to pass it anyway.
    robbed   I called time-out. In my head.
    missed   Rim's bent. Everybody knows.
    missed   Close. Closer than you.
    yes      That's what I came out for.
    yes      Do that again. Slower.
    no       What was THAT?
    no       I was open. I was OPEN.
    up       Who's got me? Nobody's got me.
    up       Check the score. I'll wait.
    up       You look tired. I look damn good.
    up       Y'all came outside for this?
    down     We're just stretching.
    down     Don't get comfortable.
    point    One more. Pack your bag.
    lights   You should've paid the bill.
    lights   Now guess where I am.
    lights   Guess who. No, guess again.
    dark     Fine. I'll play by ear.
    dark     Hey. I was using that light.
    won      Next. Who's next?
    won      Tell your friends who did this.
    won      Good game. For one of us.
    lost     My ride was leaving anyway.
    lost     Best of three. Best of FIVE.
    lost     You got one night. I live here.
    back     Great speech. Check the ball.
    back     You practiced that in the mirror.
    back     That's it? That's the whole speech?
    back     My nana talks better trash.
    back     Loud mouth. Quiet jumper.
    back     Save some for the excuses.
    back     All that chat. You shoot like THAT?`;
const commentaryObject1 = new Map();
function commentaryHelper6(value) {
  let result = commentaryObject1.get(value);
  if (!result) {
    commentaryObject1.set(value, result = calloutsHelper4(commentarySettings2[value] ?? commentarySource2));
  }
  return result;
}
const commentaryHelper7 = value => value === "off" ? 0 : value === "some" ? 1 : 2;
const commentaryLimit1 = 60;
const commentaryHelper8 = values => Math.round((1.05 + .03 * values.length) * commentaryLimit1);
const commentaryLimit2 = 52;
const commentarySettings4 = {
  poster: "dunk",
  dunk: "score",
  deep: "score",
  score: "up",
  ankles: "up",
  block: "up",
  steal: "up",
  brick: "up",
  point: "up",
  lights: "up",
  yes: "up",
  flat: "burned",
  burned: "down",
  dark: "down"
};
const commentaryHelper9 = (first, second) => (second >= 84 ? 1.2 : second >= 70 ? 2.4 : second >= 54 ? 3.6 : second >= 40 ? 5 : 7.5) * (first === 2 ? 1 : 2.6);
const commentaryHelper10 = () => ({
  makes: 0,
  misses: 0,
  bricks: 0,
  airs: 0,
  fell: 0,
  under: 0,
  over: 0,
  deep: 0,
  dunks: 0,
  blocks: 0,
  steals: 0,
  lost: 0,
  pts: 0,
  broke: 0,
  said: 0
});
class CommentaryController1 {
  constructor(cfg, crews2, z) {
    this.cfg = cfg;
    this.crews = crews2;
    this.level = cfg.rules.practice ? 0 : z.level;
    this.heard = z.heard ?? new Set();
    this.athletes = cfg.athletes;
    this.ids = cfg.athletes.map(record => record.id);
    this.nick = cfg.athletes.map(item31 => item31.nick.toUpperCase());
    this.blade = calloutsHelper6(cfg.athletes);
    this.seed(24301);
    if (this.level === 0) {
      return;
    }
    for (const item29 of this.ids) {
      commentaryHelper6(item29);
      for (const item30 of this.ids) {
        commentaryHelper2(item29, item30)?.lines();
        commentaryHelper3(item29, item30)?.lines();
      }
    }
    const value4 = this.coin(.5) ? 0 : 1;
    const value5 = z.again ? ["again", `open.${cfg.court}`, "open"] : this.coin(.55) ? [`open.${cfg.court}`, "open"] : ["open", `open.${cfg.court}`];
    this.tell(value5, 70, 0, 0, 9 * commentaryLimit1, {
      c: crews2[value4],
      o: crews2[1 - value4]
    });
  }
  nights = Array.from({
    length: athleteCount
  }, commentaryHelper10);
  names = new Array(athleteCount).fill(null);
  used = new Set();
  total = {
    ankles: 0,
    posters: 0,
    blocks: 0,
    steals: 0,
    bricks: 0,
    airs: 0,
    lights: 0
  };
  level;
  heard;
  nick;
  ids;
  rng = {
    rng: 0
  };
  scene = null;
  mc = null;
  free = 0;
  soon = -9999;
  heavy = 0;
  words = [];
  mcAt = -9999;
  mcRest = 12;
  guard = new Array(athleteCount).fill(-1);
  touched = new Array(athleteCount).fill(false);
  far = new Array(athleteCount).fill(false);
  clanked = new Array(athleteCount).fill(-999);
  flew = new Array(athleteCount).fill(-999);
  posterAt = -999;
  posterBy = -1;
  lobBy = -1;
  lobAt = -999;
  leader = -1;
  behind = [0, 0];
  lastScore = 0;
  lastName = 0;
  toldRun = 0;
  toldGap = 0;
  toldClose = false;
  toldDull = 0;
  topics = 0;
  lastPlain = -9999;
  counted = -9999;
  dark = 12;
  athletes;
  blade;
  tune(level) {
    if (!this.cfg.rules.practice) {
      this.level = level;
      if (level === 0) {
        this.scene = null;
        this.mc = null;
      }
    }
  }
  seed(value4) {
    this.rng.rng = (this.cfg.seed ^ value4) >>> 0;
  }
  roll() {
    return randomUnit(this.rng);
  }
  coin(value4) {
    return this.roll() < value4;
  }
  pick(x, y, z) {
    let result2 = null;
    let result3 = -1;
    for (const item29 of x ?? []) {
      const value4 = this.roll();
      if (!(this.used.has(item29.id) || !z && this.heard.has(item29.id) || item29.text.includes("{b}") && !y.b || item29.text.includes("{a}") && !y.a || this.blade && calloutsHelper5(item29))) {
        if (value4 > result3) {
          result3 = value4;
          result2 = item29;
        }
      }
    }
    return result2;
  }
  say(who, value4, value5, value6 = false, value7 = false) {
    const value8 = value5 >= 0 ? {
      b: this.nick[value5]
    } : {};
    const value9 = commentaryHelper6(this.ids[who]);
    for (const item29 of value6 ? [false, true] : [false]) {
      for (let index16 = value4; index16; index16 = commentarySettings4[index16]) {
        const record = this.pick(value9[index16], value8, item29);
        if (record) {
          if (!value7) {
            this.used.add(record.id);
          }
          return {
            who,
            text: calloutsHelper7(record.text, value8),
            id: record.id
          };
        }
      }
    }
    return null;
  }
  reply(x, y, z = -1) {
    return this.say(x, "back", z) ?? this.say(x, y, z);
  }
  exchange(value4, value5, value6, who, who2) {
    const value7 = value4.a === this.ids[value6] ? "a" : "b";
    const record = this.pick(value4.lines()[`${value7}.${value5}`], {}, false);
    if (!record || !record.back) {
      return null;
    }
    this.used.add(record.id);
    return [{
      who,
      text: record.text
    }, {
      who: who2,
      text: record.back
    }];
  }
  open(x, y, z) {
    if (this.level === 0 || this.level === 1 && z < 56) {
      return false;
    }
    if (x < this.soon + commentaryLimit1) {
      return z > this.heavy + 12;
    }
    return y >= this.free + commentaryHelper9(this.level, z) * commentaryLimit1;
  }
  stage(value4, value5, value6, value7, value8) {
    const values2 = value5.filter(item30 => item30 !== null);
    if (!values2.length) {
      return false;
    }
    this.drop(value4);
    this.scene = {
      weight: value6,
      from: value7,
      until: value7 + value8,
      lines: values2
    };
    this.soon = value7;
    this.heavy = value6;
    this.words = values2;
    for (const item29 of values2) {
      this.nights[item29.who].said++;
    }
    this.free = value7 + (values2.length > 1 ? commentaryLimit2 + commentaryHelper8(values2[1].text) : commentaryHelper8(values2[0].text));
    return true;
  }
  drop(value4) {
    if (value4 < this.soon) {
      for (const word of this.words) {
        this.nights[word.who].said--;
      }
    }
    this.scene = null;
    this.soon = -9999;
    this.words = [];
  }
  moment(x, y, z, w) {
    const value4 = commentarySettings3[x];
    const value5 = w + value4.wait;
    if (!this.open(w, value5, value4.weight)) {
      return false;
    }
    const value6 = (value4.weight >= 80 ? 5 : 3) * commentaryLimit1;
    if (value4.feud) {
      const value7 = this.foe(y, z, value4.feud);
      const value8 = value7 < 0 ? null : commentaryHelper2(this.ids[y], this.ids[value7]);
      if (value8 && this.coin(value7 === z ? .85 : .4)) {
        const value9 = this.exchange(value8, value4.feud, y, y, value7) ?? (value4.feud === "down" ? this.exchange(value8, "score", y, y, value7) : null);
        if (value9) {
          return this.stage(w, value9, value4.weight + 8, value5, value6);
        }
      }
    }
    const value10 = this.roll();
    const value11 = this.coin(value4.back);
    const value12 = value10 < value4.first[2] ? [2, 0, 1] : value10 < value4.first[2] + value4.first[1] ? [1, 0, 2] : [0, 1, 2];
    for (const item29 of value4.weight >= 70 ? [false, true] : [false]) {
      for (const item30 of value12) {
        const items = item30 === 2 ? this.aside(x, y, z, item29) : item30 === 1 ? z < 0 ? [] : [this.say(z, value4.theirs, y, item29)] : [this.say(y, value4.own, z, item29)];
        if (item30 === 0 && items[0] && z >= 0 && value11) {
          items.push(value4.theirs !== "flat" && this.coin(.5) ? this.reply(z, value4.theirs, y) : this.say(z, value4.theirs, y));
        }
        if (this.stage(w, items, value4.weight, value5, value6)) {
          return true;
        }
      }
    }
    return false;
  }
  aside(x, y, z, w) {
    const value4 = x !== "brick" && x !== "air" && x !== "clank";
    const value5 = value4 ? y : z;
    if (value5 < 0) {
      return [];
    }
    return this.friends(value5, value4 ? "good" : "bad") ?? [this.say(this.mate(value5), value4 ? "yes" : "no", -1, w)];
  }
  foe(x, y, z) {
    if (y >= 0 && commentaryHelper2(this.ids[x], this.ids[y])) {
      return y;
    }
    if (z !== "score") {
      return -1;
    }
    const value4 = (1 - teamOf(x)) * teamSize;
    for (let index16 = value4; index16 < value4 + teamSize; index16++) {
      if (commentaryHelper2(this.ids[x], this.ids[index16])) {
        return index16;
      }
    }
    return -1;
  }
  friends(first, second) {
    const value4 = teamOf(first) * teamSize;
    for (let index16 = value4; index16 < value4 + teamSize; index16++) {
      const value5 = index16 === first ? undefined : commentaryHelper3(this.ids[first], this.ids[index16]);
      const value6 = value5 && this.exchange(value5, second, first, index16, first);
      if (value6) {
        return value6;
      }
    }
    return null;
  }
  mate(value4) {
    const value5 = teamOf(value4) * teamSize;
    return value5 + (value4 - value5 + 1 + Math.floor(this.roll() * (teamSize - 1))) % teamSize;
  }
  any(value4) {
    return value4 * teamSize + Math.floor(this.roll() * teamSize);
  }
  near(state, second) {
    const value4 = (1 - teamOf(second)) * teamSize;
    const point = state.athletes[second];
    let result2 = -1;
    let result3 = 7;
    for (let index16 = value4; index16 < value4 + teamSize; index16++) {
      const value5 = lengthXZ(state.athletes[index16].x - point.x, state.athletes[index16].z - point.z);
      if (value5 < result3) {
        result3 = value5;
        result2 = index16;
      }
    }
    return result2;
  }
  texts() {
    const six = [];
    const mc = [];
    const apply3 = (items, second = {}) => {
      for (const item33 of Object.values(second).flat()) {
        if (item33) {
          items.push(item33.text, item33.back ?? "");
        }
      }
    };
    for (const item29 of this.ids) {
      apply3(six, commentaryHelper6(item29));
      for (const item30 of this.ids) {
        apply3(six, commentaryHelper2(item29, item30)?.lines());
        apply3(six, commentaryHelper3(item29, item30)?.lines());
      }
    }
    apply3(mc, commentaryHelper4());
    for (const item31 of this.nick) {
      for (const item32 of ["", ",", ".", "!", "?", "’s"]) {
        six.push(item31 + item32);
        mc.push(item31 + item32);
      }
    }
    return {
      six,
      mc
    };
  }
  called(first, second = false) {
    if (first < 0) {
      return "";
    }
    if (second && this.names[first] && this.coin(.75)) {
      return this.names[first];
    }
    return this.nick[first];
  }
  due(first, second) {
    if (this.level === 0 || this.level === 1 && second < 70) {
      return false;
    }
    const ratio = (first - this.mcAt) / commentaryLimit1;
    const value4 = this.level === 1 ? 2.2 : 1;
    return ratio >= (second >= 80 ? 7 : second >= 60 ? 11 : this.mcRest) * value4;
  }
  tell(value4, weight, value5, value6, value7, value8) {
    if (this.level === 0) {
      return false;
    }
    for (const kind of value4) {
      const record = this.pick(commentaryHelper4()[kind], value8, false);
      if (!record) {
        continue;
      }
      this.used.add(record.id);
      const values2 = calloutsHelper7(record.text, value8);
      this.mc = {
        kind,
        weight,
        from: value5 + value6,
        until: value5 + value6 + value7,
        text: values2[0].toUpperCase() + values2.slice(1)
      };
      this.mcAt = value5 + value6;
      if (kind.endsWith(".n")) {
        this.counted = this.mcAt;
      }
      this.mcRest = 13 + this.roll() * 7;
      return true;
    }
    return false;
  }
  vars(value4, value5, value6, value7, value8 = 0, value9 = true) {
    const value10 = this.called(value4, value9);
    return {
      ...(value4 >= 0 ? {
        a: value10
      } : {}),
      ...(value5 >= 0 ? {
        b: this.called(value5, value9 && (value4 < 0 || value10 === this.nick[value4]))
      } : {}),
      c: this.crews[value6],
      o: this.crews[1 - value6],
      n: commentaryHelper5(value8),
      d: String(value8),
      s: `${value7.score[value6]}–${value7.score[1 - value6]}`
    };
  }
  counts(first, second) {
    return first && second - this.counted >= 60 * commentaryLimit1;
  }
  christen(x, y, z, lastName) {
    if (!z || x < 0 || this.names[x] || this.level === 0 || lastName - this.lastName < 40 * commentaryLimit1 || !this.due(lastName, 80)) {
      return false;
    }
    const values2 = commentarySettings1[y].filter(item29 => !this.names.includes(item29));
    if (!values2.length) {
      return false;
    }
    const values3 = values2.filter(item29 => !this.heard.has(calloutsHelper1(item29)));
    const values4 = values3.length ? values3 : values2;
    const value4 = values4[Math.floor(this.roll() * values4.length)];
    if (this.tell(["name"], 88, lastName, 100, 7 * commentaryLimit1, {
      b: this.nick[x],
      x: value4
    })) {
      this.names[x] = value4;
      this.used.add(calloutsHelper1(value4));
      this.lastName = lastName;
      return true;
    }
    return false;
  }
  event(event, state) {
    switch (event.type) {
      case "release":
      case "dunkStart":
        {
          this.touched[event.a] = false;
          const point = state.athletes[event.a];
          this.far[event.a] = event.type === "release" && lengthXZ(attackSign(teamOf(event.a)) * courtDimensions.hoopX - point.x, point.z) > courtDimensions.arcR;
          this.guard[event.a] = event.b >= 0 && teamOf(event.b) !== teamOf(event.a) ? event.b : this.near(state, event.a);
          return;
        }
      case "rim":
      case "board":
        if (event.a >= 0) {
          this.touched[event.a] = true;
        }
        return;
      case "poster":
        this.posterAt = event.tick;
        this.posterBy = event.a;
        this.guard[event.a] = event.b;
        return;
      case "oop":
        this.lobBy = event.b;
        this.lobAt = event.tick;
        this.flew[event.a] = event.tick;
        if (this.posterBy !== event.a || event.tick - this.posterAt > commentaryLimit1) {
          this.guard[event.a] = this.near(state, event.a);
        }
        return;
      case "dunk":
        this.flew[event.a] = event.tick;
        if (event.b >= 0) {
          this.guard[event.a] = event.b;
        }
        return;
      case "score":
        this.seed(calloutsHelper2(event));
        this.onScore(event, state);
        return;
      case "miss":
        this.seed(calloutsHelper2(event));
        this.onMiss(event, state);
        return;
      case "ankles":
        this.seed(calloutsHelper2(event));
        this.onAnkles(event, state);
        return;
      case "block":
        this.seed(calloutsHelper2(event));
        this.onBlock(event, state);
        return;
      case "steal":
      case "intercept":
        this.seed(calloutsHelper2(event));
        this.onSteal(event, state);
        return;
      case "dunkMiss":
        {
          this.seed(calloutsHelper2(event));
          this.clanked[event.a] = event.tick;
          const value4 = event.b >= 0 ? event.b : this.near(state, event.a);
          if (!(this.due(event.tick, 76) && this.tell(["clank"], 76, event.tick, 90, 5 * commentaryLimit1, this.vars(-1, event.a, teamOf(event.a), state)))) {
            this.moment("clank", value4, event.a, event.tick);
          }
          return;
        }
      case "turnover":
        if (event.a >= 0) {
          this.nights[event.a].lost++;
          if (event.b < 0) {
            return;
          }
          this.seed(calloutsHelper2(event));
          this.christen(event.a, "lost", this.nights[event.a].lost >= 4, event.tick);
        }
        return;
      case "shotClock":
        {
          this.seed(calloutsHelper2(event));
          const value5 = event.k === 1 ? 1 : 0;
          if (this.due(event.tick, 70)) {
            this.tell(["clock"], 70, event.tick, 50, 4 * commentaryLimit1, this.vars(-1, -1, value5, state, this.cfg.rules.shotClock));
          }
          return;
        }
      case "tip":
        {
          this.seed(calloutsHelper2(event));
          if (this.coin(.45)) {
            this.tell(["tip"], 40, event.tick, 40, 4 * commentaryLimit1, this.vars(event.a, this.near(state, event.a), teamOf(event.a), state));
          }
          return;
        }
      case "gamePoint":
        if (event.v !== 2) {
          this.seed(calloutsHelper2(event));
          this.onPoint(event, state);
        }
        return;
      case "lightsOut":
        {
          this.seed(calloutsHelper2(event));
          this.total.lights++;
          this.dark = Math.round(event.v);
          const value6 = event.k === 1 ? 1 : 0;
          if (!(this.due(event.tick, 80) && this.coin(.5) && this.tell(["lights"], 80, event.tick, 130, 5 * commentaryLimit1, this.vars(-1, -1, value6, state))) && event.a >= 0 && this.open(event.tick, event.tick + 110, 84)) {
            this.stage(event.tick, [this.say(event.a, "lights", -1, true), this.coin(.6) ? this.say(this.any(1 - value6), "dark", -1) : null], 84, event.tick + 110, 4 * commentaryLimit1);
          }
          return;
        }
      case "special":
        {
          this.seed(calloutsHelper2(event));
          this.total.lights++;
          const value7 = [null, "fire", "air.up", "freeze", "quake"][event.v];
          if (value7 && this.due(event.tick, 80)) {
            this.tell([value7], 80, event.tick, 130, 5 * commentaryLimit1, this.vars(-1, -1, event.k === 1 ? 1 : 0, state));
          }
          return;
        }
      case "specialEnd":
        {
          if (state.phase === matchPhases.GameOver || event.a < 0) {
            return;
          }
          this.seed(calloutsHelper2(event));
          if (this.due(event.tick, 80)) {
            this.tell(["plug"], 80, event.tick, 110, 5 * commentaryLimit1, this.vars(event.a, -1, event.k === 1 ? 0 : 1, state));
          }
          return;
        }
      case "lightsOn":
        {
          if (state.phase === matchPhases.GameOver) {
            return;
          }
          this.seed(calloutsHelper2(event));
          const value8 = event.k === 1 ? 1 : 0;
          if (event.v >= .5 && this.due(event.tick, 80)) {
            this.tell(["snap"], 80, event.tick, 110, 5 * commentaryLimit1, this.vars(event.a, -1, 1 - value8, state));
          } else {
            if (event.v < .5 && this.due(event.tick, 50)) {
              this.tell(["dawn"], 50, event.tick, 30, 4 * commentaryLimit1, this.vars(-1, -1, value8, state, this.dark));
            }
          }
          return;
        }
      case "emote":
        {
          if (event.a < 0 || state.athletes[event.a].slot < 0 || state.phase === matchPhases.GameOver || !this.open(event.tick, event.tick + 8, 72)) {
            return;
          }
          this.seed(calloutsHelper2(event));
          this.stage(event.tick, [this.say(event.a, "up", -1, true), this.coin(.35) ? this.reply(this.any(1 - teamOf(event.a)), "down") : null], 72, event.tick + 8, 2 * commentaryLimit1);
          return;
        }
      case "phase":
        if (event.k === matchPhases.Inbound) {
          this.seed(calloutsHelper2(event));
          this.between(event.tick, state);
        }
        return;
      case "win":
        this.seed(calloutsHelper2(event));
        this.onWin(event, state);
        return;
      default:
        return;
    }
  }
  onScore(first, second) {
    const value4 = first.a;
    if (value4 < 0) {
      return;
    }
    const value5 = first.k === 1 ? 1 : 0;
    const value6 = 1 - value5;
    const night = this.nights[value4];
    night.makes++;
    night.misses = 0;
    night.pts += first.v;
    const value7 = this.guard[value4];
    const matches = first.tick - this.flew[value4] < 40;
    const value8 = matches && this.posterBy === value4 && first.tick - this.posterAt < 1.5 * commentaryLimit1;
    const value9 = !matches && this.far[value4];
    const lobBy = this.lobBy;
    const value10 = matches && lobBy >= 0 && lobBy !== value4 && first.tick - this.lobAt < 2 * commentaryLimit1 && teamOf(lobBy) === value5;
    this.lobBy = -1;
    if (value9) {
      night.deep++;
    }
    if (matches) {
      night.dunks++;
    }
    if (value8) {
      night.over++;
      this.total.posters++;
      if (value7 >= 0) {
        this.nights[value7].under++;
      }
    }
    this.far[value4] = false;
    this.lastScore = first.tick;
    this.toldDull = 0;
    if (second.phase === matchPhases.GameOver) {
      return;
    }
    const value11 = second.score[value5];
    const value12 = second.score[value6];
    const value13 = value11 + value12;
    const target = this.cfg.rules.target;
    this.behind[value6] = Math.max(this.behind[value6], value11 - value12);
    const value14 = Math.sign(second.score[0] - second.score[1]);
    const value15 = value14 !== 0 && this.leader !== -1 && this.leader !== (value14 > 0 ? 0 : 1) && value13 >= 6;
    if (value14 !== 0) {
      this.leader = value14 > 0 ? 0 : 1;
    }
    if (second.run[value6] === 0 && second.run[value5] <= first.v) {
      this.toldRun = 0;
    }
    const tick = first.tick;
    const value16 = this.vars(value4, value7, value5, second);
    const value17 = this.behind[value5];
    let enabled2 = false;
    if (value8) {
      const posters = this.total.posters;
      enabled2 = this.christen(value7, "under", value7 >= 0 && this.nights[value7].under >= 2, tick) || this.due(tick, 90) && this.tell(this.counts(posters === 3 || posters % 5 === 0, tick) ? ["poster.n", "poster"] : ["poster"], 90, tick, 150, 6 * commentaryLimit1, {
        ...value16,
        n: commentaryHelper5(posters)
      });
      this.moment("poster", value4, value7, tick);
      return;
    }
    const toldGap = value11 - value12;
    if (this.christen(value4, "hot", night.makes >= 5, tick) || this.christen(value4, "dunk", night.dunks >= 4, tick) || this.christen(value4, "deep", night.deep >= 3, tick)) {
      enabled2 = true;
    } else {
      if (value17 >= 5 && toldGap >= -1 && toldGap <= 1 && this.due(tick, 82)) {
        enabled2 = this.tell(["back"], 82, tick, 60, 6 * commentaryLimit1, {
          ...value16,
          n: commentaryHelper5(value17)
        });
        this.behind[value5] = 0;
      } else {
        if (second.run[value5] >= 6 && second.run[value5] >= this.toldRun + 3 && this.due(tick, 70)) {
          enabled2 = this.tell(["run"], 70, tick, 80, 6 * commentaryLimit1, this.vars(value4, value7, value5, second, second.run[value5]));
          this.toldRun = second.run[value5];
        } else {
          if (toldGap >= 8 && toldGap >= this.toldGap + 4 && this.due(tick, 72)) {
            enabled2 = this.tell(["blow"], 72, tick, 70, 6 * commentaryLimit1, value16);
            this.toldGap = toldGap;
          } else {
            if (!this.toldClose && Math.min(value11, value12) >= target - 5 && Math.abs(toldGap) <= 1 && this.due(tick, 66)) {
              enabled2 = this.tell(["close"], 66, tick, 60, 5 * commentaryLimit1, value16);
              this.toldClose = true;
            } else {
              if (night.makes >= 3 && this.coin(.6) && this.due(tick, 68)) {
                enabled2 = this.tell(["hot"], 68, tick, 60, 5 * commentaryLimit1, this.vars(value4, value7, value5, second, night.makes));
              } else {
                if (value15 && this.coin(.6) && this.due(tick, 62)) {
                  enabled2 = this.tell(["lead"], 62, tick, 90, 5 * commentaryLimit1, value16);
                } else {
                  if (toldGap === 0 && value13 >= 8 && this.coin(.5) && this.due(tick, 58)) {
                    enabled2 = this.tell(["tie"], 58, tick, 60, 5 * commentaryLimit1, value16);
                  } else {
                    if (this.due(tick, 48) && this.coin(.7)) {
                      enabled2 = this.tell(value10 ? ["oop", "dunk"] : matches ? ["dunk"] : value9 ? ["deep", "score"] : this.coin(.4) ? ["rhyme", "score"] : ["score", "rhyme"], 48, tick, 60, 5 * commentaryLimit1, value10 ? this.vars(value4, lobBy, value5, second) : value16);
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
    if (!enabled2 || this.foe(value4, value7, "score") >= 0) {
      this.moment(matches ? "dunk" : value9 ? "deep" : "score", value4, value7, tick);
    }
  }
  onMiss(first, second) {
    const value4 = first.a;
    if (value4 < 0 || first.tick - this.clanked[value4] < 90) {
      return;
    }
    const night = this.nights[value4];
    const enabled2 = !this.touched[value4];
    night.makes = 0;
    night.misses++;
    if (enabled2) {
      night.airs++;
      this.total.airs++;
    } else {
      night.bricks++;
      this.total.bricks++;
    }
    const bricks = this.total.bricks;
    const tick = first.tick;
    const value5 = this.vars(this.guard[value4], value4, teamOf(value4), second);
    let enabled3 = false;
    if (this.christen(value4, "brick", night.bricks + night.airs >= 4 && night.misses >= 2, tick)) {
      enabled3 = true;
    } else {
      if (enabled2 && this.due(tick, 78)) {
        enabled3 = this.tell(["air"], 78, tick, 40, 4 * commentaryLimit1, value5);
      } else {
        if (night.misses >= 4 && this.coin(.7) && this.due(tick, 64)) {
          enabled3 = this.tell(["cold"], 64, tick, 40, 5 * commentaryLimit1, {
            ...value5,
            n: commentaryHelper5(night.misses)
          });
        } else {
          if (!enabled2 && this.counts(bricks % 10 === 0, tick) && this.due(tick, 60)) {
            enabled3 = this.tell(["brick.n"], 60, tick, 40, 5 * commentaryLimit1, {
              ...value5,
              n: commentaryHelper5(bricks)
            });
          } else {
            if (night.misses >= 2 && this.due(tick, 40) && this.coin(.5)) {
              enabled3 = this.tell(["brick"], 40, tick, 36, 4 * commentaryLimit1, value5);
            }
          }
        }
      }
    }
    if (!enabled3) {
      if (enabled2) {
        this.moment("air", this.guard[value4], value4, tick);
      } else {
        if (this.guard[value4] >= 0 && this.coin(night.misses >= 2 ? .8 : .4)) {
          this.moment("brick", this.guard[value4], value4, tick);
        }
      }
    }
  }
  onAnkles(first, second) {
    if (first.b < 0) {
      return;
    }
    this.nights[first.b].fell++;
    this.total.ankles++;
    if (first.a >= 0) {
      this.nights[first.a].broke++;
    }
    const ankles = this.total.ankles;
    const tick = first.tick;
    const value4 = this.vars(first.a, first.b, teamOf(first.b) === 0 ? 1 : 0, second);
    if (first.a < 0) {
      return;
    }
    if (!this.christen(first.b, "floor", this.nights[first.b].fell >= 2, tick) && this.due(tick, 84)) {
      this.tell(this.counts(ankles === 3 || ankles % 5 === 0, tick) ? ["ankles.n", "ankles"] : ["ankles"], 84, tick, 150, 6 * commentaryLimit1, {
        ...value4,
        n: commentaryHelper5(ankles)
      });
    }
    this.moment("ankles", first.a, first.b, tick);
  }
  onBlock(first, second) {
    this.nights[first.a].blocks++;
    this.total.blocks++;
    if (first.b >= 0) {
      this.nights[first.b].makes = 0;
      this.nights[first.b].misses++;
    }
    const blocks2 = this.total.blocks;
    const tick = first.tick;
    const value4 = this.vars(first.a, first.b, teamOf(first.a), second);
    let result2 = this.christen(first.a, "block", this.nights[first.a].blocks >= 3, tick);
    if (!result2 && this.due(tick, 64) && this.coin(.55)) {
      result2 = this.tell(this.counts(blocks2 === 3 || blocks2 % 5 === 0, tick) ? ["block.n", "block"] : ["block"], 64, tick, 100, 5 * commentaryLimit1, {
        ...value4,
        n: commentaryHelper5(blocks2)
      });
    }
    if (!result2 || first.b >= 0 && commentaryHelper2(this.ids[first.a], this.ids[first.b])) {
      this.moment("block", first.a, first.b, tick);
    }
  }
  onSteal(first, second) {
    this.nights[first.a].steals++;
    this.total.steals++;
    const steals = this.total.steals;
    const tick = first.tick;
    const value4 = this.vars(first.a, first.b, teamOf(first.a), second);
    let result2 = this.christen(first.a, "steal", this.nights[first.a].steals >= 3, tick);
    if (!result2 && first.b >= 0 && this.due(tick, 50) && this.coin(.5)) {
      result2 = this.tell(this.counts(steals % 5 === 0, tick) ? ["steal.n", "steal"] : ["steal"], 50, tick, 70, 4 * commentaryLimit1, {
        ...value4,
        n: commentaryHelper5(steals)
      });
    }
    if (!result2 || first.b >= 0 && commentaryHelper2(this.ids[first.a], this.ids[first.b])) {
      this.moment("steal", first.a, first.b, tick);
    }
  }
  onPoint(first, second) {
    const value4 = first.k === 1 ? 1 : 0;
    const value5 = this.vars(-1, -1, value4, second);
    if (Math.min(second.score[0], second.score[1]) >= this.cfg.rules.target - 1) {
      if (this.due(first.tick, 84)) {
        this.tell(["both"], 84, first.tick, 120, 5 * commentaryLimit1, value5);
      }
      return;
    }
    if (this.coin(.5) && this.due(first.tick, 80)) {
      this.tell(["point"], 80, first.tick, 110, 5 * commentaryLimit1, value5);
      this.drop(first.tick);
      return;
    }
    if (!this.open(first.tick, first.tick + 110, 88)) {
      return;
    }
    const value6 = second.scorer >= 0 && teamOf(second.scorer) === value4 ? second.scorer : this.any(value4);
    this.stage(first.tick, [this.say(value6, "point", -1, true), this.coin(.5) ? this.say(this.any(1 - value4), "down", -1) : null], 88, first.tick + 110, 4 * commentaryLimit1);
  }
  onWin(first, second) {
    const value4 = first.k === 1 ? 1 : 0;
    if (this.level === 0) {
      return;
    }
    this.mc = null;
    const value5 = second.scorer >= 0 && teamOf(second.scorer) === value4 ? second.scorer : this.any(value4);
    const value6 = (1 - value4) * teamSize;
    let result2 = -1;
    let result3 = -1;
    for (let index16 = value6; index16 < value6 + teamSize; index16++) {
      const night = this.nights[index16];
      const value7 = (commentaryHelper2(this.ids[value5], this.ids[index16]) ? 100 : 0) + night.under * 4 + night.fell * 3 + night.bricks + night.airs * 2 + this.roll();
      if (value7 > result3) {
        result3 = value7;
        result2 = index16;
      }
    }
    const value8 = commentaryHelper2(this.ids[value5], this.ids[result2]);
    const value9 = value8 && this.exchange(value8, "won", value5, value5, result2);
    if (!this.stage(first.tick, value9 ?? [this.say(value5, "won", result2, true), this.say(result2, "lost", value5, true)], 100, first.tick + 110, 12 * commentaryLimit1)) {
      return;
    }
    const items = [];
    for (let index17 = 0; index17 < athleteCount; index17++) {
      if (this.scene.lines.some(item29 => item29.who === index17)) {
        continue;
      }
      const value10 = teamOf(index17) === value4 ? this.say(index17, "won", result2, true, true) : this.say(index17, "lost", value5, true, true);
      if (value10) {
        items.push(value10);
      }
    }
    this.scene.spare = items;
  }
  between(lastPlain, second) {
    if (this.level === 0 || second.score[0] + second.score[1] === 0) {
      return;
    }
    const value4 = second.score[0] - second.score[1];
    if (this.due(lastPlain, 20) && lastPlain >= this.soon) {
      const value5 = this.idler(second);
      const value6 = this.coin(.5) ? 0 : 1;
      const value7 = this.any(value6);
      const options2 = {
        ...this.vars(-1, this.worst(1 - value6), value6, second, 0, false),
        a: this.called(value7)
      };
      if (value5 >= 0 && this.christen(value5, "none", this.coin(.6), lastPlain) || value5 >= 0 && this.coin(.3) && this.tell(["none"], 30, lastPlain, 10, 4 * commentaryLimit1, {
        ...options2,
        b: this.called(value5)
      })) {
        return;
      }
      const crew = this.athletes[value6 * teamSize].crew;
      const value8 = this.athletes.slice(value6 * teamSize, (value6 + 1) * teamSize).every(item29 => item29.crew === crew);
      const values2 = [[`who.${this.ids[value7]}`], ["self"], ["rhyme"], [`court.${this.cfg.court}`], value8 ? [`crew.${crew}`] : ["self"], [`who.${this.ids[this.any(1 - value6)]}`], ["rhyme"]];
      const value9 = this.topics++ % values2.length;
      const value10 = values2[value9];
      if (value10[0].startsWith("who.")) {
        options2.a = this.called(this.ids.indexOf(value10[0].slice(4)));
      }
      if (value10[0] === "rhyme") {
        options2.b = this.called(this.worst(1 - value6));
      }
      if (this.tell(value10, 30, lastPlain, 10, 4.5 * commentaryLimit1, options2)) {
        return;
      }
    }
    if (!this.open(lastPlain, lastPlain + 10, 28) || lastPlain - this.lastPlain < 9 * commentaryLimit1) {
      return;
    }
    this.lastPlain = lastPlain;
    const value11 = value4 === 0 ? this.coin(.5) ? 0 : 1 : this.coin(.66) === value4 > 0 ? 0 : 1;
    const value12 = value4 === 0 || value11 === 0 == value4 > 0;
    const value13 = this.any(value11);
    const value14 = this.any(1 - value11);
    const value15 = value12 ? "down" : "up";
    this.stage(lastPlain, [this.say(value13, value12 ? "up" : "down", -1), this.coin(.3) ? this.coin(.5) ? this.reply(value14, value15) : this.say(value14, value15, -1) : null], 28, lastPlain + 10, 2.5 * commentaryLimit1);
  }
  idler(value4) {
    if (Math.max(value4.score[0], value4.score[1]) < 9) {
      return -1;
    }
    let result2 = -1;
    for (let index16 = 0; index16 < athleteCount; index16++) {
      if (value4.stats[index16].pts === 0 && !this.names[index16]) {
        if (result2 >= 0) {
          return -1;
        }
        result2 = index16;
      }
    }
    return result2;
  }
  worst(value4) {
    let result2 = value4 * teamSize;
    let result3 = -1;
    for (let index16 = result2; index16 < (value4 + 1) * teamSize; index16++) {
      const night = this.nights[index16];
      const value5 = night.fell * 2 + night.under * 3 + night.bricks + night.airs * 2 + this.roll();
      if (value5 > result3) {
        result3 = value5;
        result2 = index16;
      }
    }
    return result2;
  }
  update(value4) {
    if (this.level === 0 || (this.scene && value4.tick > this.scene.until && (this.scene = null), this.mc && value4.tick > this.mc.until && (this.mc = null), value4.phase !== matchPhases.Live)) {
      return;
    }
    const value5 = value4.tick - value4.tick % 30;
    const toldDull = value5 - Math.max(this.lastScore, 0);
    if (!(toldDull < 38 * commentaryLimit1 || toldDull < this.toldDull + 30 * commentaryLimit1 || !this.due(value5, 60))) {
      this.toldDull = toldDull;
      this.seed(value5);
      this.tell(["dull"], 60, value5, 0, 4 * commentaryLimit1, this.vars(-1, -1, 0, value4));
    }
  }
  hold(value4) {
    const {
      scene,
      mc
    } = this;
    const value5 = value4 + 18;
    if (scene && scene.from < value5) {
      const value6 = value5 - scene.from;
      scene.from += value6;
      scene.until += value6;
    }
    if (mc && mc.from < value5) {
      const value7 = value5 - mc.from;
      mc.from += value7;
      mc.until += value7;
    }
  }
  get next() {
    return this.scene;
  }
  takeScene() {
    const scene = this.scene;
    this.scene = null;
    return scene;
  }
  get nextMc() {
    return this.mc;
  }
  takeMc() {
    const mc = this.mc;
    this.mc = null;
    return mc;
  }
  swap(record) {
    if (record?.id) {
      this.used.add(record.id);
    }
  }
  lastWord(first, second) {
    const value4 = first.winner === 1 ? 1 : 0;
    const value5 = first.score[value4] - first.score[1 - value4];
    const value6 = value5 >= 8 ? "won.blow" : second >= 5 ? "won.back" : value5 <= 2 ? "won.close" : "won";
    this.seed(hashText(`${first.score[0]}-${first.score[1]}`));
    const value7 = this.vars(-1, -1, value4, first);
    const record = this.pick(commentaryHelper4()[value6], value7, false) ?? this.pick(commentaryHelper4().won, value7, false) ?? this.pick(commentaryHelper4()[value6], value7, true);
    if (record) {
      this.used.add(record.id);
    }
    if (record) {
      return calloutsHelper7(record.text, value7);
    }
    return "";
  }
}
function commentaryHelper11(values, values2, value, value2 = new Set(), value3 = false) {
  if (!values.length || !values2.length) {
    return null;
  }
  const state = {
    rng: value >>> 0
  };
  const apply = (first, second = "") => {
    const items2 = (first ?? []).filter(record3 => record3.id !== second && !record3.text.includes("{") && !(value3 && calloutsHelper5(record3)));
    const values3 = items2.filter(record3 => !value2.has(record3.id));
    const values4 = values3.length ? values3 : items2;
    if (values4.length) {
      return values4[Math.floor(randomUnit(state) * values4.length)];
    }
    return null;
  };
  const items = [];
  for (const value4 of values) {
    for (const item of values2) {
      const value5 = commentaryHelper2(value4, item);
      if (value5) {
        for (const item2 of ["a", "b"]) {
          for (const item3 of value5.lines()[`${item2}.tip`] ?? []) {
            if (item3.back && !value2.has(item3.id) && !(value3 && calloutsHelper5(item3))) {
              items.push({
                a: item2 === "a" ? value5.a : value5.b,
                b: item2 === "a" ? value5.b : value5.a,
                about: value5.about,
                lines: [item3.text, item3.back],
                ids: [item3.id]
              });
            }
          }
        }
      }
    }
  }
  if (items.length) {
    return items[Math.floor(randomUnit(state) * items.length)];
  }
  const apply2 = values3 => {
    const values4 = values3.filter(item4 => commentaryHelper6(item4).tip?.some(record3 => !value2.has(record3.id)));
    return (values4.length ? values4 : values3)[Math.floor(randomUnit(state) * (values4.length || values3.length))];
  };
  let result = apply2(values);
  let result2 = apply2(values2);
  if (randomUnit(state) < .5) {
    [result, result2] = [result2, result];
  }
  const record = apply(commentaryHelper6(result).tip);
  const record2 = apply(commentaryHelper6(result2).back) ?? apply(commentaryHelper6(result2).tip, record?.id);
  if (record && record2) {
    return {
      a: result,
      b: result2,
      about: null,
      lines: [record.text, record2.text],
      ids: [record.id, record2.id]
    };
  }
  return null;
}
const commentaryText2 = "rimlight.hud.said";
const commentaryLimit3 = 180;
function commentaryHelper12() {
  try {
    const value = JSON.parse(localStorage.getItem(commentaryText2) ?? "[]");
    return new Set(Array.isArray(value) ? value.filter(values => typeof values == "string" && values.length < 12).slice(-commentaryLimit3) : []);
  } catch {
    return new Set();
  }
}
function commentaryHelper13(lookup) {
  if (!lookup.size) {
    return;
  }
  const items = [...commentaryHelper12()].filter(item => !lookup.has(item));
  try {
    localStorage.setItem(commentaryText2, JSON.stringify([...items, ...lookup].slice(-commentaryLimit3)));
  } catch {}
}
const commentaryHelper14 = values => 1.1 + .031 * values.length;
const commentaryHelper15 = values => .6 + .02 * values.length;
const commentaryLimit4 = 25;
const commentaryLimit5 = 19;
const commentaryLimit6 = 17;
const commentaryLimit7 = .98;
const commentaryTable4 = [[0, 0], [1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const commentaryTable5 = [.95, -.95, 1.4, -1.4];
function commentaryHelper16(value) {
  const value2 = scoreHelper31(value);
  const value3 = scoreHelper29(value2);
  let size = value3 * 54 <= 170 ? 54 : value3 * 45 <= 262 ? 45 : 39;
  let rows = [value2];
  if (size === 39 && value3 * 39 > 280) {
    rows = scoreHelper32(value2);
    if (Math.max(...rows.map(scoreHelper29)) * 39 > 300) {
      size = 34;
    }
  }
  return {
    size,
    rows
  };
}
class CommentaryController2 {
  constructor(value4, env, field, tags, calls, full) {
    this.env = env;
    this.field = field;
    this.tags = tags;
    this.calls = calls;
    this.full = full;
    this.root = iconsHelper5("tt", value4);
    this.pos = new ScoreController4(this.root);
    this.vis = new ScoreController5(this.root);
    this.vis.set(0);
    this.inner = iconsHelper5("tt-in", this.root);
    this.name = new ScoreController1(iconsHelper5("tt-name", this.inner));
    const value5 = iconsHelper5("tt-text rl-tag", this.inner);
    this.size = new ScoreController3(value5, "--fs");
    this.rows = [new ScoreController1(iconsHelper5("", value5, "span")), new ScoreController1(iconsHelper5("", value5, "span"))];
    this.tail = new ScoreController3(iconsHelper5("tt-tail", this.inner, "i"), "transform");
    this.cold = new ScoreController2(this.root, "is-cold");
    this.west = new ScoreController2(this.root, "to-left");
    this.east = new ScoreController2(this.root, "to-right");
  }
  root;
  box = {
    x: 0,
    y: 0,
    w: 0,
    h: 0
  };
  who = -1;
  wait = 0;
  t = 0;
  dur = 0;
  up = false;
  text = "";
  dx = 0;
  dy = 0;
  gx = 0;
  gy = 0;
  hx = 0;
  hy = 0;
  wide = 0;
  high = 0;
  turn = 0;
  look = 0;
  best = 0;
  lost = 0;
  over = 0;
  low = false;
  pos;
  vis;
  inner;
  tail;
  size;
  cold;
  west;
  east;
  name;
  rows;
  leaving = null;
  set(first, values2) {
    const {
      text
    } = first;
    this.who = first.who;
    this.text = text;
    this.name.set(values2);
    this.cold.set(teamOf(first.who) === 1);
    const {
      size,
      rows
    } = commentaryHelper16(text);
    this.rows[0].set(rows[0]);
    this.rows[1].set(rows[1] ?? "");
    this.size.set(String(size));
    this.wide = Math.max(Math.max(...rows.map(scoreHelper29)) * size + commentaryLimit5 * 2, values2.length * 9.5 + 44, 84);
    this.high = commentaryLimit4 + 9 + rows.length * size * commentaryLimit7 + 10;
    this.inner.style.width = `calc(${this.wide.toFixed(1)} * var(--s))`;
    const value4 = hashText(text);
    this.turn = (value4 & 1 ? 1 : -1) * (1.2 + (value4 >>> 3) % 24 / 10);
  }
  show(dur, second) {
    const {
      u: env,
      calm
    } = this.env;
    this.leaving?.cancel();
    this.leaving = null;
    this.up = true;
    this.t = 0;
    this.dur = dur;
    this.look = 0;
    this.lost = 0;
    this.over = 0;
    this.low = false;
    this.box.w = this.wide * env;
    this.box.h = (this.high + commentaryLimit6) * env;
    this.hx = this.field.head[this.who].x;
    this.hy = this.field.head[this.who].y;
    this.choose(second);
    this.dx = this.gx;
    this.dy = this.gy;
    this.place();
    this.vis.set(1);
    const turn = this.turn;
    if (calm) {
      this.inner.animate([{
        opacity: 0,
        transform: `rotate(${turn}deg)`
      }, {
        opacity: 1,
        transform: `rotate(${turn}deg)`
      }], {
        duration: 120,
        fill: "forwards"
      });
    } else {
      this.inner.animate([{
        transform: `scale(1.75) rotate(${(-turn * 3.4).toFixed(1)}deg)`,
        opacity: 0
      }, {
        transform: `scale(1.3) rotate(${(-turn * 1.4).toFixed(1)}deg)`,
        opacity: 1,
        offset: .35
      }, {
        transform: `scale(.94) rotate(${(turn * 1.5).toFixed(1)}deg)`,
        offset: .68
      }, {
        transform: `scale(1) rotate(${turn.toFixed(1)}deg)`,
        opacity: 1
      }], {
        duration: 185,
        easing: "cubic-bezier(.5,0,.6,1)",
        fill: "forwards"
      });
    }
  }
  leave(value4) {
    if (!this.up) {
      return;
    }
    this.up = false;
    const {
      calm,
      u: env
    } = this.env;
    const turn = this.turn;
    const value5 = this.leaving = calm ? this.inner.animate([{
      opacity: 1,
      transform: `rotate(${turn}deg)`
    }, {
      opacity: 0,
      transform: `rotate(${turn}deg)`
    }], {
      duration: 110,
      fill: "forwards"
    }) : this.inner.animate([{
      transform: `rotate(${turn.toFixed(1)}deg)`,
      opacity: 1
    }, {
      transform: `translate(${(-value4 * 7 * env).toFixed(0)}px,0) rotate(${(turn - value4 * 5).toFixed(1)}deg) scale(1.03)`,
      opacity: 1,
      offset: .24
    }, {
      transform: `translate(${(value4 * 120 * env).toFixed(0)}px,${(-24 * env).toFixed(0)}px) rotate(${(turn + value4 * 27).toFixed(1)}deg) scale(.86)`,
      opacity: 0
    }], {
      duration: 215,
      easing: "cubic-bezier(.4,0,.9,.6)",
      fill: "forwards"
    });
    value5.onfinish = () => {
      if (this.leaving === value5) {
        this.leaving = null;
        this.vis.set(0);
      }
    };
  }
  clear() {
    this.leaving?.cancel();
    this.leaving = null;
    this.up = false;
    this.wait = 0;
    this.who = -1;
    this.over = 0;
    this.low = false;
    this.vis.set(0);
  }
  choose(value4) {
    const {
      u: env
    } = this.env;
    const {
      box
    } = this;
    const value5 = (this.tags.lift(this.who) + 5) * env;
    const maxValue = Math.max(0, box.w / 2 - 30 * env);
    const value6 = Math.max(this.field.ppm[this.who] * .35 + 8 * env, value5 > 20 * env ? 62 * env : 0) + box.w / 2;
    const value7 = box.x;
    const value8 = box.y;
    this.best = 1 / 0;
    for (const [item29, item30] of commentaryTable4) {
      this.weigh(item29 * (item30 < 0 ? value6 : maxValue) - box.w / 2, item30 < 0 ? box.h * -.6 : -value5 - box.h - item30 * 46 * env, (item30 !== 0 ? 1 : 0) + (value4 !== 0 && item29 === value4 ? 1.6 : 0) + (item29 === 0 ? .2 : 0));
    }
    for (const item31 of commentaryTable5) {
      this.weigh((item31 - .5) * box.w, -value5 - box.h, .5 + Math.abs(item31) * box.w / (90 * env) + (value4 !== 0 && Math.sign(item31) === value4 ? 1.6 : 0));
    }
    box.x = value7;
    box.y = value8;
    return this.best;
  }
  weigh(gx, gy, z) {
    const {
      box,
      field
    } = this;
    const point = field.head[this.who];
    box.x = point.x + gx;
    box.y = point.y + gy;
    this.keep(box);
    const best = field.cost(box) + field.soon(box, this.who) * 7 + (this.handler(box) ? 9 : 0) + (this.calls.hits(box) ? 9 : 0) + (this.face(box) ? 14 : 0) + this.stray(box) + z + Math.hypot(box.x - point.x - gx, box.y - point.y - gy) / (70 * this.env.u);
    if (best < this.best) {
      this.best = best;
      this.gx = gx;
      this.gy = gy;
    }
  }
  better() {
    const {
      gx,
      gy,
      box
    } = this;
    const value4 = box.x;
    const value5 = box.y;
    this.best = 1 / 0;
    this.weigh(gx, gy, 0);
    const best = this.best;
    box.x = value4;
    box.y = value5;
    if (this.choose(0) > best - 5) {
      this.gx = gx;
      this.gy = gy;
    } else {
      this.look = .25;
    }
  }
  room() {
    const {
      u: env
    } = this.env;
    if (this.field.front[this.who]) {
      this.box.w = this.wide * env;
      this.box.h = (this.high + commentaryLimit6) * env;
      return this.choose(0) < 7;
    }
    return false;
  }
  owned(who) {
    const {
      u: env,
      w: env2,
      h: env3
    } = this.env;
    const {
      head,
      front
    } = this.field;
    const point = head[who];
    if (!front[who] || point.x < env2 * .08 || point.x > env2 * .92 || point.y < 0 || point.y > env3) {
      return false;
    }
    const who2 = this.who;
    this.who = who;
    this.box.w = this.wide * env;
    this.box.h = (this.high + commentaryLimit6) * env;
    this.choose(0);
    commentarySettings5.x = point.x + this.gx;
    commentarySettings5.y = point.y + this.gy;
    commentarySettings5.w = this.box.w;
    commentarySettings5.h = this.box.h;
    this.keep(commentarySettings5);
    const matches = this.stray(commentarySettings5) === 0;
    this.who = who2;
    return matches && !this.calls.hits(commentaryHelper17(commentarySettings5));
  }
  stray(point) {
    const {
      u: env
    } = this.env;
    const {
      head,
      front
    } = this.field;
    const point2 = head[this.who];
    const value4 = point.x + this.tip(point2.x, point) + 6.5 * env;
    const value5 = point.y + point.h;
    const value6 = Math.hypot(point2.x - value4, point2.y - value5) - 4 * env;
    let result2 = 0;
    for (let index16 = 0; index16 < head.length; index16++) {
      if (index16 !== this.who && front[index16]) {
        result2 = Math.max(result2, value6 - Math.hypot(head[index16].x - value4, head[index16].y - value5));
      }
    }
    if (result2 > 0) {
      return Math.min(9, 3 + result2 / (14 * env));
    }
    return 0;
  }
  handler(value4) {
    const owner = this.owner;
    if (owner < 0 || owner === this.who || !this.field.front[owner]) {
      return false;
    }
    const {
      head,
      feet,
      ppm
    } = this.field;
    const value5 = ppm[owner];
    commentarySettings5.x = head[owner].x - value5 * .4;
    commentarySettings5.y = head[owner].y;
    commentarySettings5.w = value5 * .8;
    commentarySettings5.h = feet[owner].y - head[owner].y;
    return scoreHelper46(value4, commentarySettings5) > 0;
  }
  face(value4) {
    const {
      head,
      ppm
    } = this.field;
    const value5 = ppm[this.who];
    const point = head[this.who];
    commentarySettings5.x = point.x - value5 * .18;
    commentarySettings5.y = point.y + value5 * .08;
    commentarySettings5.w = value5 * .36;
    commentarySettings5.h = value5 * .5;
    return scoreHelper46(value4, commentarySettings5) > 0;
  }
  keep(point) {
    const {
      u: env,
      w: env2,
      h: env3,
      left,
      right
    } = this.env;
    point.x = clamp(point.x, Math.min(left, 24 * env), Math.max(right, env2 - 24 * env) - point.w);
    const value4 = point.x - env2 / 2;
    const value5 = value4 + point.w;
    const value6 = this.full[0] && value4 < -130 * env && value5 > -408 * env || this.full[1] && value5 > 130 * env && value4 < 408 * env;
    point.y = clamp(point.y, (value6 ? 148 : 112) * env, env3 - point.h - 110 * env);
  }
  tip(first, point) {
    const {
      u: env
    } = this.env;
    return clamp(first - point.x - 8 * env, 14 * env, point.w - 40 * env);
  }
  place() {
    const {
      box
    } = this;
    box.x = this.hx + this.dx;
    box.y = this.hy + this.dy;
    this.keep(box);
    this.pos.set(box.x, box.y);
    this.tail.set(`translateX(${Math.round(this.tip(this.hx, box))}px)`);
    this.west.set(this.hx < box.x);
    this.east.set(this.hx > box.x + box.w);
  }
  get seen() {
    return this.vis.value > .5;
  }
  get flying() {
    return this.leaving !== null;
  }
  owner = -1;
  update(look) {
    if (!this.up && !this.leaving) {
      return;
    }
    const point = this.field.head[this.who];
    this.hx = damp(this.hx, point.x, 13, look);
    this.hy = damp(this.hy, point.y, 7, look);
    this.dx = damp(this.dx, this.gx, 16, look);
    this.dy = damp(this.dy, this.gy, 16, look);
    this.place();
    if (!this.up) {
      return;
    }
    this.t += this.vis.value > .6 ? look : look * .4;
    const value4 = this.calls.hits(commentaryHelper17(this.box));
    const value5 = value4 || this.field.covers(this.box) || this.handler(this.box);
    this.look -= look;
    if (this.look <= 0) {
      this.look = .1;
      this.lost = this.stray(this.box) > 0 ? this.lost + 1 : 0;
      if (this.lost > 2 || value5 || this.face(this.box) || this.field.soon(this.box, this.who) > 0) {
        if (this.lost > 2) {
          this.lost = 0;
        }
        this.better();
      }
    }
    this.over = value5 ? Math.max(0, this.over) + look : Math.min(0, this.over) - look;
    if (this.over > .3) {
      this.low = true;
    } else {
      if (this.over < -.4) {
        this.low = false;
      }
    }
    const value6 = this.low ? value4 ? .12 : .35 : 1;
    const value7 = this.vis.value;
    this.vis.set(value7 > value6 ? Math.max(value6, value7 - look * 9) : Math.min(value6, value7 + look * 7));
  }
}
const commentarySettings5 = {
  x: 0,
  y: 0,
  w: 0,
  h: 0
};
const commentaryHelper17 = point => {
  commentarySettings5.x = point.x + point.w * .12;
  commentarySettings5.y = point.y;
  commentarySettings5.w = point.w * .76;
  commentarySettings5.h = point.h * .7;
  return commentarySettings5;
};
const commentaryHelper18 = value => value.up;
class CommentaryController3 {
  constructor(value4, env, field, value5, value6, called, swap) {
    this.env = env;
    this.field = field;
    this.called = called;
    this.swap = swap;
    this.all = [0, 1, 2, 3].map(() => new CommentaryController2(value4, env, field, value5, value6, this.full));
    this.dark = new ScoreController2(value4, "is-dark");
  }
  all;
  dark;
  ready = null;
  cast = [];
  written = 0;
  night = false;
  spare = [];
  second = null;
  full = [false, false];
  prepare(ready) {
    if (this.ready === ready) {
      return;
    }
    this.ready = ready;
    this.written = 0;
    this.dark.set(this.night);
    const items = this.all.filter(item29 => !item29.up && item29.wait <= 0);
    this.cast = [...items.filter(item29 => !item29.flying), ...items.filter(item29 => item29.flying)].slice(0, ready.lines.length);
    this.write(ready);
  }
  write(value4) {
    const line = value4.lines[this.written];
    if (line) {
      this.cast[this.written++]?.set(line, this.called(line.who));
      return true;
    }
    return false;
  }
  rehearse(callback, second) {
    this.dark.set(second);
    ["No.", "Go get your coat.", "You will want to sit down for this one.", "Somebody write that down before he says that it never happened."].forEach((text, index16) => {
      this.all[index16].set({
        who: index16 + 1,
        text
      }, callback(index16 + 1));
      this.all[index16].show(9, 0);
    });
  }
  room(first, second) {
    if (this.ready !== first || !this.cast[0]) {
      return true;
    }
    this.own(second);
    const [cast] = this.cast;
    if (first.spare) {
      return cast.owned(first.lines[0].who) || this.other(cast, first.lines[0], first.spare) !== null;
    }
    return cast.room();
  }
  other(x, y, z) {
    return z.find(item29 => teamOf(item29.who) === teamOf(y.who) && x.owned(item29.who)) ?? null;
  }
  recast(target, second) {
    if (target.owned(second.who)) {
      return true;
    }
    const value4 = this.other(target, second, this.spare);
    this.swap(value4);
    if (value4) {
      target.set(value4, this.called(value4.who));
    }
    return value4 !== null;
  }
  play(first, second) {
    for (this.hush(0), this.prepare(first); this.write(first);) {
      ;
    }
    this.dark.set(this.night);
    this.ready = null;
    const [cast, cast2] = this.cast;
    if (!cast) {
      return;
    }
    this.own(second);
    this.spare = first.spare ?? [];
    this.second = first.spare ? first.lines[1] ?? null : null;
    if (first.spare) {
      this.recast(cast, first.lines[0]);
    }
    const value4 = cast2 ? Math.sign(this.field.head[cast2.who].x - this.field.head[cast.who].x) : 0;
    const value5 = cast2 ? commentaryHelper15(cast.text) : 0;
    cast.show(Math.max(commentaryHelper14(cast.text), value5 + .38), value4);
    if (cast2) {
      cast2.wait = value5;
      cast2.dur = commentaryHelper14(cast2.text);
    }
  }
  hush(value4 = 1) {
    for (const item29 of this.all) {
      item29.wait = 0;
      if (item29.up) {
        item29.leave(value4 || (item29.box.x < this.env.w / 2 ? -1 : 1));
      }
    }
  }
  mute() {
    for (const item29 of this.all) {
      item29.wait = 0;
    }
  }
  clear() {
    for (const item29 of this.all) {
      item29.clear();
    }
    this.ready = null;
    this.second = null;
  }
  get talking() {
    for (const item29 of this.all) {
      if (item29.wait > 0 || item29.up && item29.t < item29.dur - .25) {
        return true;
      }
    }
    return false;
  }
  get idle() {
    for (const item29 of this.all) {
      if (item29.up || item29.wait > 0) {
        return false;
      }
    }
    return true;
  }
  drop(value4) {
    for (const item29 of this.all) {
      if (item29.who === value4 && item29.up) {
        item29.leave(item29.box.x < this.env.w / 2 ? -1 : 1);
      }
    }
  }
  sweep(value4) {
    for (const item29 of this.all) {
      if (item29.up && scoreHelper46(item29.box, value4) > 0) {
        item29.leave(item29.box.x + item29.box.w / 2 < this.env.w / 2 ? -1 : 1);
      }
    }
  }
  get spot() {
    let result2 = null;
    for (const item29 of this.all) {
      if (item29.up && (!result2 || item29.t < result2.t)) {
        result2 = item29;
      }
    }
    return result2 && result2.box;
  }
  boxes() {
    return this.all.filter(item29 => item29.up && item29.seen).map(item29 => ({
      kind: "say",
      box: {
        ...item29.box
      }
    }));
  }
  own(value4) {
    const {
      ball,
      volt,
      lightsTeam
    } = value4.view;
    for (const item29 of this.all) {
      item29.owner = ball.owner;
    }
    this.full[0] = lightsTeam < 0 && volt[0] >= .999;
    this.full[1] = lightsTeam < 0 && volt[1] >= .999;
  }
  update(wait, y, z) {
    this.night = y.view.lightsTeam >= 0;
    if (!z && this.all.some(commentaryHelper18)) {
      this.dark.set(this.night);
    }
    if (this.ready) {
      this.write(this.ready);
    }
    this.own(y);
    for (const item29 of this.all) {
      if (item29.wait > 0 && (item29.wait -= wait, item29.wait <= 0)) {
        item29.wait = 0;
        if (this.second) {
          const second = this.second;
          this.second = null;
          if (!this.recast(item29, second)) {
            continue;
          }
          item29.dur = commentaryHelper14(item29.text);
        }
        const value4 = this.all.find(item30 => item30.up);
        const value5 = value4 ? Math.sign(this.field.head[value4.who].x - this.field.head[item29.who].x) || 1 : 0;
        item29.show(item29.dur, value5);
        if (value4) {
          value4.dur = Math.min(value4.dur, value4.t + .34);
        }
      }
      item29.update(wait);
      if (item29.up && item29.t >= item29.dur) {
        const value6 = this.all.find(item30 => item30 !== item29 && item30.up);
        item29.leave(value6 ? value6.box.x > item29.box.x ? -1 : 1 : item29.box.x + item29.box.w / 2 < this.env.w / 2 ? -1 : 1);
      }
    }
  }
}
const commentaryLimit8 = 3.45;
const commentaryText3 = "cubic-bezier(.12,.86,.24,1)";
const commentaryLimit9 = 340;
const commentaryLimit10 = 190;
class CommentaryController4 {
  constructor(first, env) {
    this.env = env;
    this.root = iconsHelper5("in", first);
    this.vis = new ScoreController5(this.root);
    this.vis.set(0);
    this.dispose = env.app.onChange(() => this.hang());
  }
  root;
  vis;
  live = [];
  up = false;
  t = 0;
  going = 0;
  duel = null;
  marks = [];
  get showing() {
    return this.up;
  }
  build(first, second) {
    const {
      env
    } = this;
    const {
      cfg
    } = first;
    const {
      app
    } = env;
    const entry = app.courts.find(record => record.id === cfg.court);
    this.root.replaceChildren();
    const value4 = this.duel = this.quarrel(cfg, second);
    const value5 = iconsHelper5("in-court", this.root);
    const value6 = (entry?.name ?? "").toUpperCase();
    const value7 = /^(THE)\s+(.+)$/.exec(value6);
    iconsHelper5("in-when", value5, "div", entry ? `${entry.time}. ${entry.place}.` : "");
    if (value7) {
      iconsHelper5("in-the", value5, "div", value7[1]);
    }
    const items = value7 ? [value7[2]] : scoreHelper41(value6, 860, 62) >= 170 || !value6.includes(" ") ? [value6] : commentaryHelper19(value6);
    const value8 = (value4 && (env.w < env.h * 1.55 || env.h < 560) ? .76 : 1) * Math.min(value7 ? 250 : 230, ...items.map(item31 => scoreHelper41(item31, 860, 62)));
    const value9 = iconsHelper5("in-name", value5);
    value9.style.setProperty("--fs", value8.toFixed(1));
    for (const item29 of items) {
      iconsHelper5("", value9, "span", item29);
    }
    const value10 = iconsHelper5("in-rule", value5);
    if (cfg.rules.houseRule && entry) {
      iconsHelper5("in-rulename rl-tag", value10, "b", entry.rule.name);
      iconsHelper5("", value10, "span", entry.rule.text);
    } else {
      iconsHelper5("in-rulename rl-tag", value10, "b", cfg.rules.practice ? "Open run" : "Street rules");
      iconsHelper5("", value10, "span", cfg.rules.practice ? "Nobody is counting." : `First to ${cfg.rules.target}${cfg.rules.winByTwo ? ", by two" : ""}. No fouls, no crying.`);
    }
    if (!cfg.rules.practice) {
      for (const item30 of [0, 1]) {
        const value11 = iconsHelper5(`in-crew in-c${item30}${value4 ? " is-duel" : ""}`, this.root);
        const value12 = iconsHelper5("in-list", value11);
        if (value4) {
          this.stepAside(value11, cfg, item30, first);
        }
        iconsHelper5("in-crewname", value12, "div", scoreHelper9(app, cfg, item30));
        for (let index16 = 0; index16 < teamSize; index16++) {
          const value13 = item30 * teamSize + index16;
          const value14 = iconsHelper5("in-man", value12);
          const value15 = iconsHelper5("", value14, "b", scoreHelper13(cfg, value13));
          const index17 = first.view.slots.findIndex(item31 => item31.athlete === value13);
          if (index17 >= 0) {
            const value16 = iconsHelper5("in-who", value14, "i", cfg.slots[index17].name);
            value16.style.color = scoreHelper12(env, cfg, index17);
          }
          const value17 = value4?.who.indexOf(value13) ?? -1;
          if (value4 && value17 >= 0) {
            this.speak(value11, value15, cfg, value13, value4.lines[value17], value17);
          }
        }
      }
    }
    const values2 = scoreHelper11(first);
    if (values2.length) {
      const value18 = iconsHelper5("in-skip", this.root);
      value18.innerHTML = `${scoreHelper21(app, "shoot", scoreHelper10(app, first, values2[0]))}<span>Skip</span>`;
    }
  }
  quarrel(config, second) {
    const {
      app
    } = this.env;
    if (config.rules.practice || app.profile.settings.trash === "off") {
      return null;
    }
    const matches = app.match?.mode === "online";
    const values2 = config.athletes.map(record => record.id);
    const value4 = values2.slice(0, teamSize);
    const value5 = values2.slice(teamSize);
    const value6 = commentaryHelper11(value4, value5, config.seed, matches ? undefined : commentaryHelper12(), calloutsHelper6(config.athletes));
    if (value6) {
      if (!matches && !second) {
        commentaryHelper13(new Set(value6.ids));
      }
      return {
        who: value4.includes(value6.a) && value5.includes(value6.b) ? [value4.indexOf(value6.a), teamSize + value5.indexOf(value6.b)] : [teamSize + value5.indexOf(value6.a), value4.indexOf(value6.b)],
        lines: value6.lines
      };
    }
    return null;
  }
  stepAside(element, y, z, w) {
    const {
      w: env,
      h: env2,
      u: env3
    } = this.env;
    const ratio = (env / (env2 < 560 ? env2 / 900 : env3) - (env < env2 * 1.55 ? 1384 : 1512)) / 2;
    let result2 = 0;
    let result3 = 0;
    for (let index16 = z * teamSize; index16 < (z + 1) * teamSize; index16++) {
      const value4 = scoreHelper38(scoreHelper13(y, index16), 62) * 74;
      const entry = y.slots[w.view.slots.findIndex(item29 => item29.athlete === index16)];
      result2 = Math.max(result2, value4);
      result3 = Math.max(result3, value4 + (entry ? 30 + Math.min(commentaryLimit10, scoreHelper38(entry.name, 100, 750) * 19) : 0));
    }
    const maxValue = Math.max(0, Math.min(ratio, result3 - commentaryLimit9));
    const value5 = commentaryLimit9 + maxValue;
    const matches = value5 < result3 * .8;
    element.classList.toggle("is-stacked", matches);
    element.style.setProperty("--more", maxValue.toFixed(0));
    element.style.setProperty("--fit", (matches ? Math.min(.72, value5 / result2) : Math.min(1, value5 / result3)).toFixed(3));
  }
  speak(value4, value5, state, value6, value7, value8) {
    iconsHelper5(`in-face in-f${value8}`, value4).dataset.who = state.athletes[value6].id;
    this.hang();
    this.marks[value8] = new CalloutsController3(value5, "under", "in-under");
    const value9 = iconsHelper5(`tt-free in-said in-s${value8}`, value4);
    const value10 = iconsHelper5("tt-in", value9);
    const {
      size,
      rows
    } = commentaryHelper16(value7);
    value10.style.setProperty("--fs", String(size));
    iconsHelper5("tt-name", value10, "div", scoreHelper13(state, value6));
    const value11 = iconsHelper5("tt-text rl-tag", value10);
    for (const row of rows) {
      iconsHelper5("", value11, "span", row);
    }
    iconsHelper5("tt-tail", value10, "i");
  }
  hang() {
    for (const item29 of this.root.querySelectorAll(".in-face:empty")) {
      const value4 = this.env.app.portrait(item29.dataset.who);
      if (value4) {
        const value5 = iconsHelper5("", item29, "img");
        value5.src = value4;
        value5.alt = "";
      }
    }
  }
  run(value4, value5, duration, delay = 0, easing = commentaryText3) {
    if (value4) {
      this.live.push(value4.animate(value5, {
        duration,
        delay,
        easing,
        fill: "backwards"
      }));
    }
  }
  enter() {
    if (this.env.calm) {
      this.run(this.root, [{
        opacity: 0
      }, {
        opacity: 1
      }], 160, 0, "linear");
      return;
    }
    const apply3 = value4 => [...this.root.querySelectorAll(value4)];
    const items = [{
      opacity: 0
    }, {
      opacity: .9,
      offset: .14
    }, {
      opacity: .1,
      offset: .28
    }, {
      opacity: .35,
      offset: .44
    }, {
      opacity: 1,
      offset: .56
    }, {
      opacity: .5,
      offset: .7
    }, {
      opacity: 1
    }];
    for (const item29 of [...apply3(".in-the"), ...apply3(".in-name")]) {
      this.run(item29, items, 330, 80, "linear");
    }
    apply3(".in-when").forEach(item31 => this.run(item31, [{
      opacity: 0,
      transform: "translateX(-24px)"
    }, {
      opacity: 1,
      transform: "none"
    }], 200, 380));
    apply3(".in-rule").forEach(item31 => this.run(item31, [{
      clipPath: "inset(0 100% 0 0)"
    }, {
      clipPath: "inset(0 0 0 0)"
    }], 260, 620));
    apply3(".in-crew").forEach((item31, index16) => {
      const value4 = index16 ? 1 : -1;
      this.run(item31, [{
        transform: `translateX(${value4 * 110}%)`
      }, {
        transform: "none"
      }], 240, 900 + index16 * 120);
      item31.querySelectorAll(".in-man").forEach((item32, index17) => this.run(item32, [{
        transform: `translateX(${value4 * 60}%)`,
        opacity: 0
      }, {
        transform: "none",
        opacity: 1
      }], 170, 1040 + index16 * 120 + index17 * 70));
    });
    if (this.duel) {
      let result2 = 1120;
      for (const item30 of [0, 1]) {
        const matches = this.duel.who[item30] < teamSize;
        const [items2, items3] = [apply3(`.in-f${item30}`)[0], apply3(`.in-s${item30} .tt-in`)[0]];
        this.run(items2, [{
          transform: `translate(${matches ? -60 : 60}%,30%)`,
          opacity: 0
        }, {
          transform: "none",
          opacity: 1
        }], 210, 1010 + item30 * 110);
        this.run(items3, [{
          transform: "scale(1.7) rotate(9deg)",
          opacity: 0
        }, {
          transform: "scale(1.26) rotate(3deg)",
          opacity: 1,
          offset: .35
        }, {
          transform: "scale(.94) rotate(-4deg)",
          offset: .7
        }, {
          transform: "none",
          opacity: 1
        }], 190, result2, "cubic-bezier(.5,0,.6,1)");
        this.marks[item30].draw((value4, value5, value6, value7 = 0, value8) => this.run(value4, value5, value6 * 1e3, value7 * 1e3, value8), result2 / 1e3 + .1, .13);
        result2 += Math.min(1e3, commentaryHelper15(this.duel.lines[item30]) * 1e3);
      }
    }
    apply3(".in-skip").forEach(item31 => this.run(item31, [{
      opacity: 0
    }, {
      opacity: 1
    }], 200, 1500, "linear"));
  }
  open(first, second = false) {
    this.clear();
    this.up = true;
    this.build(first, second);
    this.vis.set(1);
    this.enter();
  }
  begin() {
    this.clear();
  }
  rehearse(value4) {
    this.open(value4, true);
  }
  clear() {
    for (const item29 of this.live) {
      item29.cancel();
    }
    this.live = [];
    this.vis.set(0);
    this.root.replaceChildren();
    this.up = false;
    this.going = 0;
    this.t = 0;
    this.duel = null;
    this.marks.length = 0;
  }
  update(first, second) {
    const state = second.view;
    const value4 = state.phase === matchPhases.Intro && state.phaseT < commentaryLimit8;
    if (value4 && !this.up) {
      this.open(second);
    }
    if (this.up) {
      this.t += first;
      if (!value4 && this.going === 0) {
        this.going = .16;
        if (!this.env.calm) {
          this.root.querySelectorAll(".in-crew").forEach((item29, index16) => this.live.push(item29.animate([{
            transform: "none"
          }, {
            transform: `translateX(${index16 ? 110 : -110}%)`
          }], {
            duration: 160,
            easing: "ease-in",
            fill: "forwards"
          })));
        }
      }
      if (this.going > 0) {
        this.going -= first;
        this.vis.set(Math.max(0, this.going / .16));
        if (this.going <= 0) {
          this.clear();
        }
      }
    }
  }
}
function commentaryHelper19(value) {
  const values = value.split(" ");
  let result = 1;
  let ratio = 1 / 0;
  for (let index = 1; index < values.length; index++) {
    const value2 = Math.abs(values.slice(0, index).join(" ").length - values.slice(index).join(" ").length);
    if (value2 < ratio) {
      ratio = value2;
      result = index;
    }
  }
  return [values.slice(0, result).join(" "), values.slice(result).join(" ")];
}
const commentaryHelper20 = (first, second) => first.split(/(\{\w\})/).filter(Boolean).map(item => /^\{\w\}$/.test(item) ? item === "{n}" ? second.n ?? "" : {
  name: second[item[1]] ?? ""
} : item);
const commentaryHelper21 = (...value) => new CalloutsController18(value);
const commentarySettings6 = {
  ankles: commentaryHelper21("{b} sat down. {a} kept walking.", "{a} sent {b} the wrong way. All the way.", "{a} put {b} on the asphalt without a finger."),
  poster: commentaryHelper21("{a} went over {b}. There are pictures.", "{b} had the best view of {a} all night.", "{a} landed. {b} was already down there.", "{a} used {b} as a ladder."),
  block: commentaryHelper21("{a} sent {b} home without dinner.", "{b} asked nicely. {a} said no.", "{a} read {b} the house rules."),
  dunk: commentaryHelper21("{a} brought out the {n}. The rim felt it.", "One {n}, signed {a}."),
  oop: commentaryHelper21("{b} threw it at the roof. {a} lives there.", "{b} to {a}, over everybody."),
  dark: commentaryHelper21("{c} killed the lights and took {n}.", "{c} put up {n} in the dark.", "{c} went dark. {n} went missing."),
  darkNone: commentaryHelper21("{c} killed the lights for nothing.", "{c} paid for the dark and tripped over it."),
  spent: commentaryHelper21("{c} fired {p} and took {n}.", "{p}, courtesy of {c}. {n} points of it.", "{n} for {c} during {p}. Fair is fair."),
  spentNone: commentaryHelper21("{c} wasted a perfectly good {p}.", "{c} fired {p}. The rim did not notice."),
  quake: commentaryHelper21("{a} moved the ground. Three people went with it.", "{a} shook the block and strolled through what was left."),
  plug: commentaryHelper21("{a} pulled the plug on {p}.", "{a} sent {p} back to the kitchen."),
  lit: commentaryHelper21("{a} turned the lights back on. Rude.", "{a} ended the party."),
  run: commentaryHelper21("{c} scored {n} straight. Unsupervised.", "{n} in a row for {c}. It got quiet."),
  front: commentaryHelper21("{a} put {c} in front for good.", "{a} took the lead and hid it."),
  deep: commentaryHelper21("{a} hit one from {n} meters. On purpose.", "{a} from {n} meters, without permission."),
  back: commentaryHelper21("{c} were {n} down. Were.", "{c} came back from {n} down and kept going."),
  lastDeep: commentaryHelper21("{a} ended it from {n} meters. Good night.", "{a} didn't even come inside to end it."),
  lastDunk: commentaryHelper21("{a} ended it at the rim, with feeling.", "{a} hung up the last one."),
  last: commentaryHelper21("{a} ended it.", "{a} locked up.", "{a} made the last one and asked who's next.")
};

export { CommentaryController1, CommentaryController3, CommentaryController4, commentaryHelper11, commentaryHelper12, commentaryHelper13, commentaryHelper15, commentaryHelper16, commentaryHelper20, commentaryHelper5, commentaryHelper7, commentarySettings6, commentaryTable1, commentaryText1 }
