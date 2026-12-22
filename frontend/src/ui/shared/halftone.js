// Shared icons, colors, style and DOM helpers. See issues 017.

const dotSpacing = 14;
function makeToneTexture(direction) {
  const value = direction === "r" || direction === "l";
  const canvas = document.createElement("canvas");
  canvas.width = value ? 640 : 56;
  canvas.height = value ? 56 : 640;
  const context = canvas.getContext("2d");
  for (let index = -1; index * (dotSpacing / 2) <= canvas.height + dotSpacing; index++) {
    for (let index2 = -1; index2 * dotSpacing <= canvas.width + dotSpacing; index2++) {
      const value2 = index2 * dotSpacing + (index & 1 ? dotSpacing / 2 : 0);
      const value3 = index * (dotSpacing / 2);
      const value4 = value ? value2 / canvas.width : value3 / canvas.height;
      const value5 = direction === "r" || direction === "d" ? 1 - value4 : value4;
      const value6 = dotSpacing * .52 * Math.pow(Math.max(0, value5), .9);
      if (!(value6 < .35)) {
        context.beginPath();
        context.arc(value2, value3, value6, 0, Math.PI * 2);
        context.fill();
      }
    }
  }
  return `url(${canvas.toDataURL("image/png")})`;
}
function makeDotTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = dotSpacing;
  const context = canvas.getContext("2d");
  for (const [item, item2] of [[0, 0], [dotSpacing, 0], [0, dotSpacing], [dotSpacing, dotSpacing], [dotSpacing / 2, dotSpacing / 2]]) {
    context.beginPath();
    context.arc(item, item2, dotSpacing * .2, 0, Math.PI * 2);
    context.fill();
  }
  return `url(${canvas.toDataURL("image/png")})`;
}
let texturesInstalled = false;
function installMenuTextures() {
  if (texturesInstalled) {
    return;
  }
  texturesInstalled = true;
  const style = document.documentElement.style;
  for (const item of ["r", "l", "d", "u"]) {
    style.setProperty(`--tone-${item}`, makeToneTexture(item));
  }
  style.setProperty("--dots", makeDotTexture());
}

export { installMenuTextures }
