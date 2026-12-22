// Pause menu, settings and subpages. See issues 095, 019.

import { jsx } from 'preact/jsx-runtime'
import { Fragment } from 'preact'
import { musicCatalog } from '../../audio/playlist.js'

const creditDomain = url => url.replace(/^https:\/\//, "").replace(/\/$/, "");
const licenseLinks = {
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC0 1.0": "https://creativecommons.org/publicdomain/zero/1.0/"
};
const CreditLink = props => jsx("a", {
  href: props.to,
  target: "_blank",
  rel: "noopener noreferrer",
  children: creditDomain(props.to)
});
// Show each track title, preferred credit or fallback artist, licence and source link in catalogue order, then link the CC BY 4.0 and CC0 1.0 terms.
function MusicCredits() {
  return jsx(Fragment, {
    children: [jsx("ul", {
      class: "records",
      children: musicCatalog.map(record => jsx("li", {
        "data-f": `by-${record.id}`,
        "data-snd": "none",
        children: [jsx("b", {
          children: record.title
        }), jsx("span", {
          children: [record.credit ?? record.by, ", ", record.licence]
        }), jsx(CreditLink, {
          to: record.page
        })]
      }, record.id))
    }), jsx("p", {
      class: "records-terms",
      children: [jsx("span", {
        children: "All of them were cut and mixed for the game."
      }), ["CC BY 4.0", "CC0 1.0"].map(item => jsx("span", {
        children: [item, ": ", jsx(CreditLink, {
          to: licenseLinks[item]
        })]
      }, item))]
    })]
  });
}

export { MusicCredits }
