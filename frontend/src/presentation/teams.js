// Team palettes and display names. See issues 092.

import { teamLights, teamNames } from '../catalog/rules.js'

const standardTeamLights = [teamLights.hot, teamLights.cold];
const accessibleTeamLights = ["#ffd83d", "#4a6bff"];
// Select yellow and blue for the alternate palette or the usual orange and light blue for both the stage and match lighting.
const teamPalette = colorblind => colorblind ? accessibleTeamLights : standardTeamLights;
const teamLabels = colorblind => colorblind ? ["YELLOW", "BLUE"] : teamNames;

export { teamLabels, teamPalette }
