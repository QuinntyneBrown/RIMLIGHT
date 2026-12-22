// Shared icons, colors, style and DOM helpers. See issues 017.

import { jsx } from 'preact/jsx-runtime'
import iconPaths from '../../data/ui/shared/icons/iconPaths.json' with {type:'json'}

const MenuIcon = props => jsx("svg", {
  class: `m-icon ${props.class ?? ""}`,
  viewBox: "0 0 24 24",
  "aria-hidden": "true",
  children: jsx("path", {
    d: iconPaths[props.n],
    fill: "currentColor",
    "fill-rule": "evenodd"
  })
});
// Identify the device on each seat strip with a pad, arrows for the second keyboard layout, or the default keyboard icon.
const getDeviceIconName = deviceKind => deviceKind === "pad" ? "pad" : deviceKind === "kb2" ? "arrows" : "keyboard";

export { MenuIcon, getDeviceIconName }
