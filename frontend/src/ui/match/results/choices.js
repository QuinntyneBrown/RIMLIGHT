// Result story, statistics and rematch controls. See issues 096, 120.

import { fitLabel } from '../../hud/typography.js'

const resultLockMs = 700;
function fitWinnerName(caption) {
  const value = fitLabel(caption, 880, 62);
  if (value >= 165 || !caption.includes(" ")) {
    return {
      lines: [caption],
      fs: Math.min(236, value)
    };
  }
  const values = caption.split(" ");
  let result = 1;
  let ratio = 1 / 0;
  for (let index = 1; index < values.length; index++) {
    const value2 = Math.abs(values.slice(0, index).join(" ").length - values.slice(index).join(" ").length);
    if (value2 < ratio) {
      ratio = value2;
      result = index;
    }
  }
  const lines = [values.slice(0, result).join(" "), values.slice(result).join(" ")];
  return {
    lines,
    fs: Math.min(112, ...lines.map(item => fitLabel(item, 880, 62)))
  };
}
function resultChoices(mode, won, canRematch) {
  const options2 = {
    a: "menu",
    label: "Walk home"
  };
  if (mode === "online") {
    return [...(canRematch ? [{
      a: "rematch",
      label: "Run it back"
    }, {
      a: "lobby",
      label: "Back to the lobby"
    }] : []), options2];
  }
  if (mode === "circuit") {
    if (won) {
      return [{
        a: "next",
        label: "Next block"
      }, {
        a: "rematch",
        label: "Run it back"
      }, options2];
    }
    return [{
      a: "rematch",
      label: "Run it back"
    }, {
      a: "next",
      label: "Back to the map"
    }, options2];
  }
  return [{
    a: "rematch",
    label: "Run it back"
  }, ...(mode === "quick" ? [{
    a: "next",
    label: "Change crews"
  }] : []), options2];
}

export { fitWinnerName, resultChoices, resultLockMs }
