// Team palettes and display names. See issues 092.

import { teamLights, teamNames } from '../catalog/rules.js'

const standardTeamLights = [teamLights.hot, teamLights.cold];
const accessibleTeamLights = ["#ffd83d", "#4a6bff"];
const teamPalette = colorblind => colorblind ? accessibleTeamLights : standardTeamLights;
const teamLabels = colorblind => colorblind ? ["YELLOW", "BLUE"] : teamNames;

export { teamLabels, teamPalette }
