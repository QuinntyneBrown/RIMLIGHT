// Loading pages and progress store. See issues 095, 091.

import streetNotices from '../../data/ui/loading/notices/streetNotices.json' with {type:'json'}
import courtNotices from '../../data/ui/loading/notices/courtNotices.json' with {type:'json'}
import flyers from '../../data/ui/loading/notices/flyers.json' with {type:'json'}
import playingTips from '../../data/ui/loading/notices/playingTips.json' with {type:'json'}

const posterOpeners = [["No crying on the court.", "See rule 1."], ["There are no fouls.", "Stop asking about fouls."], ["No excuses after ten.", "It is after ten."], ["Respect your elders.", "Then cross them over."], ["Be nice.", "We are kidding."], ["Winners stay on.", "Losers stay quiet."]];
const signatures = ["signed, nobody", "the management (there is none)", "LATE FEE approves", "do not take this down again"];
const badAdvice = ["Close your eyes. The rim is where you left it.", "If you can’t beat them, count louder.", "Pass to whoever yells. Even if it's them.", "Fade away. Further. Further. Is that your car?", "Blame the ball. It can’t talk.", "Say you’re hurt. Then dunk.", "New shoes, new person.", "Shoot first. Find the rim later.", "Celebrate early. Beat the traffic.", "Let them score. They’ll get tired of it.", "Guard the fast one with your feelings.", "Look at the crowd. They came for you."];

export { badAdvice, courtNotices, flyers, playingTips, posterOpeners, signatures, streetNotices }
