// Commentary data, rivalries and introductions. See issues 093.

import { parseLines } from './lines.js'
import nicknames from '../../data/ui/hud/scripts/nicknames.json' with {type:'json'}

const announcerName = "LATE FEE";
// Supply LATE FEE’s tagged court openings, play reactions, nicknames and closing lines for lazy parsing and placeholder substitution.
const announcerScript = `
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
let announcerCache = null;
const announcerLines = () => announcerCache ??= parseLines(announcerScript);
const numberWords = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const spokenNumber = number => numberWords[number] ?? String(number);
// Index each athlete’s dialogue by roster ID with separate tags for initiating, reacting and answering.
const athleteScripts = {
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
// Provide generic dialogue for an unknown athlete ID while leaving gaps in a known athlete’s script to the topic fallback chain.
const customScript = `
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
const scriptCache = new Map();
function athleteLines(athleteId) {
  let result = scriptCache.get(athleteId);
  if (!result) {
    scriptCache.set(athleteId, result = parseLines(athleteScripts[athleteId] ?? customScript));
  }
  return result;
}

export { announcerLines, announcerName, athleteLines, nicknames, spokenNumber }
