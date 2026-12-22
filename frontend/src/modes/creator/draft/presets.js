// Appearance presets, editor options, randomization and identities. See issues 103, 104.

import { ratingKeys } from '../../../catalog/rules.js'
import { crews } from '../../../catalog/roster.js'

const ratingsFromValues = (...value) => Object.fromEntries(ratingKeys.map((item, index) => [item, value[index]]));
const ratingPresets = [{
  label: "Shooter",
  pos: "WING",
  stats: ratingsFromValues(88, 90, 76, 68, 40, 74, 66, 40, 50, 48)
}, {
  label: "Handler",
  pos: "GUARD",
  stats: ratingsFromValues(70, 62, 94, 86, 52, 88, 64, 34, 42, 48)
}, {
  label: "Flyer",
  pos: "WING",
  stats: ratingsFromValues(62, 44, 78, 58, 92, 88, 58, 50, 54, 56)
}, {
  label: "Stopper",
  pos: "GUARD",
  stats: ratingsFromValues(54, 50, 56, 60, 50, 76, 95, 80, 61, 58)
}, {
  label: "Wall",
  pos: "BIG",
  stats: ratingsFromValues(50, 26, 40, 52, 86, 46, 62, 90, 94, 94)
}, {
  label: "A bit of all",
  pos: "WING",
  stats: ratingsFromValues(64, 64, 64, 64, 64, 64, 64, 64, 64, 64)
}];
const crewChoices = crews.filter(record => record.id !== "kilowatt").map(record => ({
  v: record.id,
  label: record.name
}));
const sumRatings = stats => ratingKeys.reduce((first, second) => first + stats[second], 0);
const bodyControls = [{
  k: "height",
  label: "Height"
}, {
  k: "bulk",
  label: "Weight"
}, {
  k: "muscle",
  label: "Muscle"
}, {
  k: "shoulders",
  label: "Shoulders"
}, {
  k: "chest",
  label: "Chest"
}, {
  k: "belly",
  label: "Belly"
}, {
  k: "hips",
  label: "Hips"
}, {
  k: "arms",
  label: "Arms"
}, {
  k: "legs",
  label: "Legs"
}, {
  k: "head",
  label: "Head"
}];

export { bodyControls, crewChoices, ratingPresets, sumRatings }
