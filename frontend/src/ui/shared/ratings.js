// Pause menu, settings and subpages. See issues 095, 019.

const ratingNames = {
  shoot: "Shooting",
  deep: "Long shots",
  handle: "Dribbling",
  dish: "Passing",
  dunk: "Dunking",
  speed: "Speed",
  lock: "Defense",
  swat: "Blocking",
  glass: "Rebounds",
  power: "Strength"
};
const crewForAthlete = (crews2, athlete) => crews2.find(record => record.id === athlete?.crew);
const athleteAccent = (crews2, athlete) => (athlete.id.startsWith("custom-") ? undefined : crewForAthlete(crews2, athlete))?.colors.primary ?? athlete.look.top.accent;
const formatHeight = metres => `${metres.toFixed(2)} m`;

export { athleteAccent, crewForAthlete, formatHeight, ratingNames }
