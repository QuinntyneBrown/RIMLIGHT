// Commentary data, rivalries and introductions. See issues 093.

import { parseLines } from './lines.js'

const dialoguePair = (first, second, about, page) => {
  let result = null;
  return {
    a: first,
    b: second,
    about,
    page,
    lines: () => result ??= parseLines(page)
  };
};
// Keep the 12 rival pairs in script order so the a or b prefix identifies the opening speaker on either team and one ID covers both lines.
const rivalries = [dialoguePair("cannonball", "thorn", "one splash, eleven dead roses", `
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
    b.won    The roses send regards. // Which ones? The wet ones?`), dialoguePair("turnstile", "matinee", "nine films, zero tickets", `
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
    b.won    That makes ten films. // I was IN this one!`), dialoguePair("tilt", "whistle", "a lifetime ban and machine twelve", `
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
    b.won    See you in forty years. // I'll be at the fence!`), dialoguePair("antenna", "filament", "one mast, twelve listeners", `
    a.tip    Your mast is eating my signal. // Oh! You're the humming!
    b.tip    I hear your show at lunch. // ...That's listener twelve.
    a.score  Received. Loud. Clear. // Could you do that quieter?
    b.score  Was I in the way again? // For nine YEARS, Lumi.
    b.score  Is it clearer now? // It was clearer BEFORE.
    a.take   Blocked. How do YOU like it? // Is this about the mast?
    b.take   I turned you down a bit. // You can DO that?
    a.won    Tonight's headline: me. // I'll listen. I'm right there.
    b.won    I'll move the mast. A bit. // ...Thank you.`), dialoguePair("riptide", "midnight", "the forty-first wallet", `
    a.tip    Forty-one was mine, you know. // It only had sand in it.
    b.tip    Still no wallet, Koa? // Still no shame, Nova?
    a.score  That goes in my wallet. MINE. // What wallet?
    b.score  Go on, put it in your... oh. // That was my SAVINGS.
    b.score  I bought these shoes with it. // I KNEW it.
    a.take   Now we're even. // Check again.
    b.take   Forty-three. Also yours. // I only had the ONE!
    b.down   Lie still. I'm browsing. // Hands off my pockets.
    a.won    Loser returns the wallet. // I'll mail you the sand.
    b.won    Drinks are on me. On you. // So you DO have it.`), dialoguePair("bigbatch", "blackice", "two tons of rice", `
    a.tip    Two tons of rice, Noor. Where? // Eaten.
    b.tip    Hungry? // YOU'RE asking ME?
    a.score  That's for the rice! // Nice rice.
    b.score  Delicious. // Does she mean my RICE?
    b.score  Seconds. // That was TWO TONS of seconds!
    a.take   I'm taking it back by the spoon. // Long night.
    b.take   This too. // First the rice. Now THIS.
    a.won    My rice. My door. Friday. // Thursday.
    b.won    Needed salt. // She COOKED it?`), dialoguePair("trovao", "ohm", "ninety drums and one good sleeper", `
    a.tip    Ninety drums. Under your window. // That was you? I slept.
    b.tip    Is it loud? I never notice. // I will MAKE you notice.
    a.score  Did you hear THAT one? // Somebody say something?
    a.score  Blink! Just once! For me! // I did. In March.
    b.score  Nice and quiet here. // You do this on PURPOSE!
    a.take   Dance! One step! ONE! // I'm saving it.
    b.take   Shh. // Did you just SHUSH a drum?
    a.down   He MOVED! Everybody saw! // Gravity did that.
    a.won    You tapped your foot. I SAW it. // Cramp.
    b.won    Good night. I mean that. // A HUNDRED drums. Tomorrow.`), dialoguePair("ladeira", "ledge", "stairs or no stairs", `
    a.tip    Four hundred steps. With a bag. // Forty floors. No stairs.
    b.tip    I hear you use the stairs. // Every day. What do YOU carry?
    a.score  That's for the top floor. // I LIVE on the top floor.
    b.score  Short cut. // There are no short cuts.
    b.score  You were on the landing. // I was resting my BAG.
    a.take   Sorry we missed you. // I was RIGHT here.
    b.take   Nobody delivers up here. // I did. Twice. You were out.
    b.down   See? That's a floor. // I know what a floor is.
    a.won    Race you. The stairs. Now. // I'll wait at the top.
    b.won    You're breathing hard. // I'm breathing CORRECTLY.`), dialoguePair("orchid", "funnelcake", "a three out of ten for the bouquet", `
    a.tip    Still weeping at weddings? // You made the BRIDE weep!
    b.tip    You gave the bouquet a THREE! // It was a generous three.
    a.score  That was a nine. For reference. // Those were BEAUTIFUL lilies!
    b.score  What do you give THAT? // A two. One for the noise.
    b.score  And that's for my sister! // Tell her I liked the ribbon.
    a.take   Withdrawn from competition. // Just like the BOUQUET!
    b.take   Judge THIS! // Derivative.
    a.won    You're leaking again. // It's the PIER! It's damp!
    b.won    Come to the next wedding! // I'll bring a pencil.`), dialoguePair("express", "tumbleweed", "a truck called Mabel", `
    a.tip    That truck's got a year. Tops. // You take that back.
    b.tip    Mabel says hello. She's purring. // That's not purring. That's a rod.
    a.score  THAT'S how brakes should sound. // Leave my truck out of this.
    b.score  Hear that? Old engine, working. // Old engine, begging.
    a.take   Keeping this for parts. // You said that about my TRUCK.
    b.take   My truck hit a wall like you once. // And who fixed the wall?
    a.down   There's your problem. // I'm FINE. The truck's FINE.
    a.won    Bring the truck in. I'll be gentle. // She doesn't like you.
    b.won    Want a ride home? // In THAT?`), dialoguePair("extraspicy", "zero", "level five, and he said mild", `
    a.tip    He ate level five and said MILD // It was mild.
    b.tip    I measured it. It was warm. // WARM he said WARM
    a.score  How's that is that mild is it // Getting there.
    b.score  Mild. // STOP SAYING THAT
    b.score  Do you have anything hotter? // I'll get the BIG spoon
    a.take   That's level eight I just made it up // Is there a nine?
    b.take   The bill, please. // You're not DONE you're not DONE
    a.won    One drop you sweated I SAW it // Condensation.
    b.won    My compliments to the kitchen. // Level TEN tomorrow no water`), dialoguePair("redwood", "tumbleweed", "the bird that blocked the hook", `
    a.tip    The bird says hello. // That was YOUR bird?
    b.tip    Keep that bird at home. // It goes where it's needed.
    a.score  One for the nest. // I'm buying a cat.
    b.score  No bird tonight. // It's watching.
    a.take   It showed me how. // I KNEW it was coached.
    a.won    It wants the feather back. // That's evidence.
    b.won    Tell the bird who won. // It saw. It's sulking.`)];
// Group reactions by teammate pair and outcome so a teammate can open the exchange and the player involved can answer.
const friendships = [dialoguePair("lanes", "whistle", "the stopwatch and the rulebook", `
    a.good   Good turn. Now walk back. // You timed me. I saw you.
    b.good   Eleven seconds to jump that high. // Worth every one.`), dialoguePair("cannonball", "whistle", "splashing", `
    a.good   What's the rule on splashing? // More?
    a.bad    Otis. Feet first next time. // Belly first. Always.`), dialoguePair("express", "laststop", "the night shift", `
    a.good   Quiet, that wheel. // Greased it for you, Sol.
    b.good   You hum flat, you know. // Mm-hm. Hmm-hm.`), dialoguePair("turnstile", "laststop", "the gate at platform two", `
    a.good   I fixed that gate twice. // I know. Thank you.
    b.good   You could've ridden for free! // I like to walk.`), dialoguePair("forklift", "blackice", "three words a year", `
    a.good   Nice. // She said NICE. Did you hear it?
    b.good   Was that a smile? // No.
    b.good   I'm making you a scarf. // Black.`), dialoguePair("matinee", "midnight", "being twins", `
    a.good   Same jumper since we were six. // Same complaint since we were six.
    b.good   Give it back. // That's the GAME, Vera.
    b.good   Mom said share. // Mom's not here.`), dialoguePair("bigbatch", "extraspicy", "one kitchen, two speeds", `
    a.good   Good but slow but good but slow // Chew your words, Posy.
    b.good   Did you eat today? // Eat WHEN eat WHEN`), dialoguePair("steam", "bigbatch", "where he went", `
    a.good   Where's he gone now? // Here.`), dialoguePair("orchid", "thorn", "the greenhouse", `
    a.good   That goes in the greenhouse. // South side, please.
    b.good   Eight. You hunched. // I've been digging all day.`), dialoguePair("filament", "ohm", "looking up", `
    a.good   Wave once in a while. // I DO wave! Look UP!
    b.good   You moved! I saw it from up there! // Don't tell anyone.`), dialoguePair("breaker", "ohm", "the payroll", `
    b.good   That's why I pay you. // You pay me?`), dialoguePair("pipa", "trovao", "six in the morning", `
    a.good   That deserves ninety drums! // Not at six again. Please.
    b.good   I felt that in the string. // Feel it Tuesday! Bring a recorder!`), dialoguePair("antenna", "ledge", "overhead traffic", `
    b.good   Overhead traffic: one Ledge. // Stop reporting me.`), dialoguePair("riptide", "tilt", "the van and the arcade", `
    a.good   You're LATE! But nice! // I was early. For tomorrow.
    a.good   BONUS ROUND! Do it AGAIN! // Waves don't do requests.
    b.good   Whose name goes on that one? // YOURS! With an extra letter!`)];
const rivalryFor = (first, second) => rivalries.find(item => item.a === first && item.b === second || item.a === second && item.b === first);
const friendshipFor = (first, second) => friendships.find(item => item.a === first && item.b === second || item.a === second && item.b === first);

export { friendshipFor, rivalries, rivalryFor }
