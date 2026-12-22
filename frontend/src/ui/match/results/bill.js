// Result story, statistics and rematch controls. See issues 096, 120.

import { chooseLine } from './stories.js'

const charges = [{
  k: "posters",
  what: "Poster rights",
  price: 12e3
}, {
  k: "ankles",
  what: "Ankles, pair",
  other: "Directions, wrong",
  price: 4500
}, {
  k: "airs",
  what: "Air, unused",
  price: 999
}, {
  k: "lights",
  what: "Lights, off",
  price: 8e3
}, {
  k: "bricks",
  what: "Bricks, assorted",
  price: 250
}, {
  k: "blocks",
  what: "Shots, returned",
  price: 600
}, {
  k: "steals",
  what: "Ball, misplaced",
  price: 1100
}];
const voiceCharges = [["My voice", 2e4], ["Listening to you", 15e3], ["Cord, rent of", 3500], ["Aunt’s toast, late", 650], ["Asking about it", 9900]];
// Price up to five event types in cents, reserving a line for free excuses when the losers spoke, then add a fee seeded by the match.
function calculateBill(totals, words, seed, hasProsthesis = false) {
  const items = charges.filter(item => totals[item.k] > 0).slice(0, words ? 4 : 5).map(item => ({
    n: totals[item.k],
    what: hasProsthesis && item.other || item.what,
    price: item.price * totals[item.k]
  }));
  if (words) {
    items.push({
      n: words,
      what: "Excuses",
      price: 0
    });
  }
  const [feeLabel, feeCents] = chooseLine(voiceCharges, {
    rng: (seed ^ 45329) >>> 0
  });
  items.push({
    n: 1,
    what: feeLabel,
    price: feeCents
  });
  return {
    items,
    due: items.reduce((first, second) => first + second.price, 0)
  };
}
const formatBill = cents => cents ? `${Math.floor(cents / 100).toLocaleString("en")}.${String(cents % 100).padStart(2, "0")}` : "declined";

export { calculateBill, formatBill }
