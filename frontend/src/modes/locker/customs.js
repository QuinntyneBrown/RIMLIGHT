// Appearance presets, editor options, randomization and identities. See issues 103, 104.

// Disable Somebody new and Make a twin once the Locker holds twelve customs while leaving existing athletes editable.
const customRosterCapacity = 12;
// Prefix up to eight base-36 digits from one random draw with custom- for a new draft or twin, preserving the assigned ID through subsequent edits.
const customPlayerId = () => `custom-${Math.random().toString(36).slice(2, 10)}`;
// Strip a trailing space and number, take the first 11 UTF-16 code units and trim them, then give a deep copy a new ID and the first unused numbered nickname starting at 2.
function makeTwin(source, customs) {
  const nicknameStem = source.nick.replace(/ \d+$/, "").slice(0, 11).trim();
  let suffixNumber = 2;
  for (; customs.some(item => item.nick === `${nicknameStem} ${suffixNumber}`);) {
    suffixNumber++;
  }
  return {
    ...structuredClone(source),
    id: customPlayerId(),
    nick: `${nicknameStem} ${suffixNumber}`
  };
}

export { customPlayerId, customRosterCapacity, makeTwin }
