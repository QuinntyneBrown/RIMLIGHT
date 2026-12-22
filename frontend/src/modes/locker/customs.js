// Appearance presets, editor options, randomization and identities. See issues 103, 104.

const customRosterCapacity = 12;
const customPlayerId = () => `custom-${Math.random().toString(36).slice(2, 10)}`;
function makeTwin(source, customs) {
  const value = source.nick.replace(/ \d+$/, "").slice(0, 11).trim();
  let result = 2;
  for (; customs.some(item => item.nick === `${value} ${result}`);) {
    result++;
  }
  return {
    ...structuredClone(source),
    id: customPlayerId(),
    nick: `${value} ${result}`
  };
}

export { customPlayerId, customRosterCapacity, makeTwin }
