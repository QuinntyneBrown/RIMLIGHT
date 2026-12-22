// Campaign tiers, rivals, substitutions and map text. See issues 107, 108.

import { streetRules } from '../../pickup/rules.js'

// Group court IDs into three tiers of three followed by The Crown, preserving the traversal order used to suggest the next block.
const blockTiers = [["deepend", "underline", "nineclouds"], ["pier", "morro", "mirage"], ["icebox", "lantern", "glasshouse"], ["crown"]];
const blockTier = court => blockTiers.findIndex(item => item.includes(court));
// Look up the opponent level by row for the saved city difficulty (Rookie through Nightmare) and column for the court tier (opening blocks through The Crown).
const blockDifficulties = [[0, 0, 0, 1], [0, 1, 1, 2], [1, 2, 2, 3], [2, 3, 3, 3]];
const blockTargets = [11, 15, 21, 21];
const isLit = (circuit, court) => circuit.beaten.includes(court);
// Require a win at each court in the first three tiers so repeated wins cannot replace a missing light on the way to The Crown.
const allNineLit = circuit => blockTiers.slice(0, 3).flat().every(item => isLit(circuit, item));
// Open every court on a finished run, always allow opening and previously won blocks, and otherwise require all nine other lights for The Crown or two distinct wins in the preceding tier.
function blockOpen(circuit, court) {
  const tierIndex = blockTier(court);
  if (tierIndex === 0 || circuit.finished || isLit(circuit, court)) {
    return true;
  }
  if (tierIndex === 3) {
    return allNineLit(circuit);
  }
  return blockTiers[tierIndex - 1].filter(item => isLit(circuit, item)).length >= 2;
}
// Choose the first unlit playable court in tier order for map focus, falling back to The Crown when none remain.
const suggestedBlock = circuit => blockTiers.flat().find(item => !isLit(circuit, item) && blockOpen(circuit, item)) ?? "crown";
// Copy street rules and override only the point target (11, 15, 21 or 21 by tier) and the opposing crew’s difficulty for the selected city and tier.
function blockRules(circuit, court) {
  const tierIndex = blockTier(court);
  return {
    ...streetRules,
    target: blockTargets[tierIndex],
    difficulty: blockDifficulties[circuit.difficulty][tierIndex]
  };
}

export { blockOpen, blockRules, blockTier, blockTiers, isLit, suggestedBlock }
