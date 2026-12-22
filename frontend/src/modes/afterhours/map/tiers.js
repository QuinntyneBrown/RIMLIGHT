// Campaign tiers, rivals, substitutions and map text. See issues 107, 108.

import { streetRules } from '../../pickup/rules.js'

const blockTiers = [["deepend", "underline", "nineclouds"], ["pier", "morro", "mirage"], ["icebox", "lantern", "glasshouse"], ["crown"]];
const blockTier = court => blockTiers.findIndex(item => item.includes(court));
const blockDifficulties = [[0, 0, 0, 1], [0, 1, 1, 2], [1, 2, 2, 3], [2, 3, 3, 3]];
const blockTargets = [11, 15, 21, 21];
const isLit = (circuit, court) => circuit.beaten.includes(court);
const allNineLit = circuit => blockTiers.slice(0, 3).flat().every(item => isLit(circuit, item));
function blockOpen(circuit, court) {
  const value = blockTier(court);
  if (value === 0 || circuit.finished || isLit(circuit, court)) {
    return true;
  }
  if (value === 3) {
    return allNineLit(circuit);
  }
  return blockTiers[value - 1].filter(item => isLit(circuit, item)).length >= 2;
}
const suggestedBlock = circuit => blockTiers.flat().find(item => !isLit(circuit, item) && blockOpen(circuit, item)) ?? "crown";
function blockRules(circuit, court) {
  const value = blockTier(court);
  return {
    ...streetRules,
    target: blockTargets[value],
    difficulty: blockDifficulties[circuit.difficulty][value]
  };
}

export { blockOpen, blockRules, blockTier, blockTiers, isLit, suggestedBlock }
