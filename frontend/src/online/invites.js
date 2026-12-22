// Invite links and sharing controls. See issues 112.

import { createElement } from 'preact'
import { classNames } from '../ui/shared/styles.js'
import { jsx } from 'preact/jsx-runtime'
import { iconsHelper1 } from '../ui/icons.js'

// Read the page's rimlight:home metadata as supplied and return null for a missing or empty value.
const siteUrl = () => document.querySelector('meta[name="rimlight:home"]')?.content || null;
// Indicate whether a WebSocket address or a page home URL is available for a direct invitation link.
const canShareRoom = transport => transport === "ws" || siteUrl() !== null;
// Append the room code as a fragment to the current origin and path for WebSocket games or to the page's home URL, falling back to manual code instructions without a URL.
const shareLink = (transport, code) => {
  const baseUrl = transport === "ws" ? `${location.origin}${location.pathname}` : siteUrl();
  if (baseUrl) {
    return `Play RIMLIGHT with me: ${baseUrl}#${code}`;
  }
  return `RIMLIGHT, room ${code}. Open the page I shared with you, go to Online, then Enter a code: ${code}`;
};
// Wrap a labeled plus button with tabIndex −1 in a hidden claude-share element for the host page to expose.
const ShareButton = props => createElement("claude-share", {
  hidden: true,
  class: classNames("m-share", props.class)
}, jsx("button", {
  type: "button",
  tabIndex: -1,
  children: [jsx(iconsHelper1, {
    n: "plus"
  }), props.text]
}));

export { ShareButton, canShareRoom, shareLink }
