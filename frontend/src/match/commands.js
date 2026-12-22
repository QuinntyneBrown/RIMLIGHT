// Bounded controls and wire encoding. See issues 030, 116.

import { inputButtons } from '../catalog/rules.js'

const commandAxisScale = 127;
const commandBytes = 6;
const inputMask = Object.values(inputButtons).reduce((first, second) => first | second, 0);
const maxAxisMagnitude = 1.01;
const quantizeAxis = value => Math.round(value * commandAxisScale) / commandAxisScale || 0;
const finiteAxis = value => Number.isFinite(value) ? value : 0;
// Zero nonfinite values, normalize each movement or aim vector longer than 1.01, round axes to steps of 1/127 and keep only defined button bits in the destination.
function clampCommand(source, target) {
  let mx = finiteAxis(source.mx);
  let mz = finiteAxis(source.mz);
  let ax = finiteAxis(source.ax);
  let az = finiteAxis(source.az);
  const moveLength = Math.sqrt(mx * mx + mz * mz);
  if (moveLength > maxAxisMagnitude) {
    mx /= moveLength;
    mz /= moveLength;
  }
  const aimLength = Math.sqrt(ax * ax + az * az);
  if (aimLength > maxAxisMagnitude) {
    ax /= aimLength;
    az /= aimLength;
  }
  target.mx = quantizeAxis(mx);
  target.mz = quantizeAxis(mz);
  target.ax = quantizeAxis(ax);
  target.az = quantizeAxis(az);
  target.buttons = finiteAxis(source.buttons) & inputMask;
  return target;
}
// Return a fresh sample containing only the four quantized axes and masked buttons so callers can keep the original input intact.
const normalizeCommand = command => clampCommand(command, {
  mx: 0,
  mz: 0,
  ax: 0,
  az: 0,
  buttons: 0
});
// Sanitize one sample, then write mx, mz, ax and az as signed bytes scaled by 127 followed by the masked buttons as a little-endian uint16.
function writeCommand(command, view, offset) {
  const normalized = normalizeCommand(command);
  view.setInt8(offset, Math.round(normalized.mx * commandAxisScale));
  view.setInt8(offset + 1, Math.round(normalized.mz * commandAxisScale));
  view.setInt8(offset + 2, Math.round(normalized.ax * commandAxisScale));
  view.setInt8(offset + 3, Math.round(normalized.az * commandAxisScale));
  view.setUint16(offset + 4, normalized.buttons, true);
}
// Read six bytes at the supplied offset, divide each signed axis by 127 and sanitize the vectors and little-endian button mask again on receipt.
function readCommand(view, offset) {
  return normalizeCommand({
    mx: view.getInt8(offset) / commandAxisScale,
    mz: view.getInt8(offset + 1) / commandAxisScale,
    ax: view.getInt8(offset + 2) / commandAxisScale,
    az: view.getInt8(offset + 3) / commandAxisScale,
    buttons: view.getUint16(offset + 4, true)
  });
}

export { clampCommand, commandBytes, normalizeCommand, readCommand, writeCommand }
