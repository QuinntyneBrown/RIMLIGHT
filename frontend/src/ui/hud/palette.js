// HUD elements, team score and marker positions. See issues 092.

const hudUnit = hudScale => Math.min(2.4, Math.max(.62, window.innerHeight / 1080)) * hudScale;
const escapeText = text => text.replace(/[&<>"']/g, value => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
})[value]);
const hexChannel = channel => Math.round(Math.min(255, Math.max(0, channel))).toString(16).padStart(2, "0");
const rgbChannels = color => {
  const int = parseInt(color.slice(1), 16);
  return [int >> 16 & 255, int >> 8 & 255, int & 255];
};
const rgbHex = (red, green, blue) => `#${hexChannel(red)}${hexChannel(green)}${hexChannel(blue)}`;
const mixHex = (from, to, weight) => {
  const value = rgbChannels(from);
  const value2 = rgbChannels(to);
  return rgbHex(value[0] + (value2[0] - value[0]) * weight, value[1] + (value2[1] - value[1]) * weight, value[2] + (value2[2] - value[2]) * weight);
};
const rgbaCss = (color, alpha) => {
  const [value, value2, value3] = rgbChannels(color);
  return `rgba(${value},${value2},${value3},${alpha})`;
};
function shadeTeam(color, y, z = 0) {
  const [value, value2, value3] = rgbChannels(color);
  const ratio = value / 255;
  const ratio2 = value2 / 255;
  const ratio3 = value3 / 255;
  const maxValue = Math.max(ratio, ratio2, ratio3);
  const minValue = Math.min(ratio, ratio2, ratio3);
  const value4 = maxValue - minValue;
  let ratio4 = (maxValue + minValue) / 2;
  const value5 = value4 === 0 ? 0 : value4 / (1 - Math.abs(2 * ratio4 - 1));
  let result = value4 === 0 ? 0 : maxValue === ratio ? (ratio2 - ratio3) / value4 % 6 : maxValue === ratio2 ? (ratio3 - ratio) / value4 + 2 : (ratio - ratio2) / value4 + 4;
  result = ((result * 60 + y) % 360 + 360) % 360;
  ratio4 = Math.min(1, Math.max(0, ratio4 + z));
  const value6 = (1 - Math.abs(2 * ratio4 - 1)) * value5;
  const value7 = value6 * (1 - Math.abs(result / 60 % 2 - 1));
  const value8 = ratio4 - value6 / 2;
  const rounded = Math.floor(result / 60);
  const [value9, value10, value11] = rounded === 0 ? [value6, value7, 0] : rounded === 1 ? [value7, value6, 0] : rounded === 2 ? [0, value6, value7] : rounded === 3 ? [0, value7, value6] : rounded === 4 ? [value7, 0, value6] : [value6, 0, value7];
  return rgbHex((value9 + value8) * 255, (value10 + value8) * 255, (value11 + value8) * 255);
}

export { escapeText, hudUnit, mixHex, rgbaCss, shadeTeam }
