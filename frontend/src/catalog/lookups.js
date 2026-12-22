// Catalog lookups and match configuration. See issues 011, 021, 007.

import { crews, roster } from './roster.js'
import { courts } from './courts.js'

// Capture the last record for each ID in a private map shared by a string-only membership check and a getter that throws a catalog-specific error on a miss.
const createCatalog = (kind, entries) => {
  const byId = new Map(entries.map(record => [record.id, record]));
  return {
    has: value => typeof value == "string" && byId.has(value),
    get: value => {
      const value2 = byId.get(value);
      if (!value2) {
        throw new Error(`Unknown ${kind} "${value}"`);
      }
      return value2;
    }
  };
};
// Index the built-in roster once so custom athlete validation and face reference lookups use the same reserved IDs.
const athletesById = createCatalog("athlete", roster);
// Index crew records by their own IDs so the match display can resolve a shared crew name from three teammates.
const crewsById = createCatalog("crew", crews);
// Index court records once for both venue validation and display lookups, leaving the lobby's random choice outside the catalog.
const courtsById = createCatalog("court", courts);
// Retain the built-in getter by reference so a missing face template raises an unknown athlete error without falling back to a custom player.
const getAthlete = athletesById.get;
// Keep the crew getter independent of its receiver so an unknown ID still throws before the match display can read the crew name.
const getCrew = crewsById.get;
// Share the same throwing getter between court palette selection and the results screen's venue name lookup.
const getCourt = courtsById.get;
// Check exact string membership so a custom athlete submission cannot reuse a built-in ID.
const hasAthlete = athleteId => athletesById.has(athleteId);
// Recognize only catalog court IDs so lobby callers can allow the random choice separately while a match start requires a concrete venue.
const hasCourt = courtId => courtsById.has(courtId);
var specialKinds = (value => {
  value[value.Lights = 0] = "Lights";
  value[value.Fire = 1] = "Fire";
  value[value.Air = 2] = "Air";
  value[value.Freeze = 3] = "Freeze";
  value[value.Quake = 4] = "Quake";
  return value;
})(specialKinds || {});
const teamSpecials = [{
  id: "lights",
  name: "LIGHTS OUT",
  what: "Every basket pays 2 more. Turbo never runs out."
}, {
  id: "fire",
  name: "HEAT WAVE",
  what: "Your shots hardly miss, and every basket pays 1 more."
}, {
  id: "air",
  name: "BIG AIR",
  what: "Jump way higher. Dunks are hard to stop and pay 2 more."
}, {
  id: "freeze",
  name: "DEEP FREEZE",
  what: "The other crew can barely move, and their shots go cold."
}, {
  id: "quake",
  name: "EARTHQUAKE",
  what: "Knocks them all down for half a tube. Dunk before they are up for 1 more."
}];
const shoeHeightMeters = .035;

export { getAthlete, getCourt, getCrew, hasAthlete, hasCourt, shoeHeightMeters, specialKinds, teamSpecials }
