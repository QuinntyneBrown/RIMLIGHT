// Callout templates, labels and scheduling. See issues 093.

import { hashText } from '../../match/math.js'

const lineId = text => hashText(text).toString(36);
const eventSeed = event => event.key.charCodeAt(0) === 35 ? parseInt(event.key.slice(1), 36) >>> 0 : hashText(event.key);
const typographicQuotes = text => text.trim().replace(/(^|[\s(])"/g, "$1“").replace(/"/g, "”").replace(/(^|[\s(])'/g, "$1‘").replace(/'/g, "’");
function parseLines(script) {
  const options2 = {};
  for (const item of script.split(`
`)) {
    const value = /^\s*(\S+)\s+(.+)$/.exec(item);
    if (!value) {
      continue;
    }
    const [text, back] = value[2].split(" // ").map(typographicQuotes);
    (options2[value[1]] ??= []).push({
      id: lineId(text),
      text,
      ...(back ? {
        back
      } : {})
    });
  }
  return options2;
}
const lowerLimbTerms = /\b(ankles?|pairs?|knees?|legs?|feet|foot|toes?|heels?|shoes?|sneakers?|laces?|socks?|running|hop(s|ped|ping)?|limp\w*)\b/i;
const refersToLegs = line => lowerLimbTerms.test(line.text) || line.back !== undefined && lowerLimbTerms.test(line.back);
const hasBlade = roster2 => roster2.some(item => item.look.acc.some(event => event.type === "blade_r"));
const fillLine = (text, vars) => text.replace(/\{(\w)\}/g, (first, second) => vars[second] ?? "");

export { eventSeed, fillLine, hasBlade, lineId, lowerLimbTerms, parseLines, refersToLegs }
