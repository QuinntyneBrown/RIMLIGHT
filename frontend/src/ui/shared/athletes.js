// Pause menu, settings and subpages. See issues 095, 019.

import { useGameApp } from '../navigation/focus.js'
import { useState } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'
import { classNames, cssVariables } from './styles.js'
import { ratingKeys } from '../../catalog/rules.js'
import { ratingNames } from './ratings.js'

// Show a silhouette with up to two initials when the portrait is absent or failed, remembering the failed source so a replacement can load.
function AthletePortrait(props) {
  const portraitSrc = useGameApp().portrait(props.c.id);
  const [failedSrc, setFailedSrc] = useState("");
  const showImage = portraitSrc && failedSrc !== portraitSrc;
  return jsx("span", {
    class: classNames("m-face", props.class, !showImage && "is-blank"),
    children: showImage ? jsx("img", {
      src: portraitSrc,
      alt: "",
      draggable: false,
      decoding: "async",
      onError: () => setFailedSrc(portraitSrc)
    }) : jsx("svg", {
      viewBox: "0 0 128 160",
      preserveAspectRatio: "xMidYMax meet",
      "aria-hidden": "true",
      children: [jsx("path", {
        class: "b",
        d: "M64 34c-15 0-25 11-25 29 0 12 4 22 10 28l-1 12C26 109 10 118 6 160h116c-4-42-20-51-42-57l-1-12c6-6 10-16 10-28 0-18-10-29-25-29Z"
      }), jsx("path", {
        class: "r",
        d: "M39 63c0-18 10-29 25-29-12 3-20 13-20 29 0 12 3 22 9 28l-1 15c-23 6-36 16-40 54H6c4-42 20-51 42-57l1-12c-6-6-10-16-10-28Z"
      }), jsx("text", {
        x: "66",
        y: "146",
        children: props.c.nick.split(/\s+/).map(item => item[0]).join("").slice(0, 2)
      })]
    })
  });
}
// Divide each of the ten ratings and any comparison values by 99 for the bars, highlighting ratings of at least 90 or below 45.
function RatingBars(props) {
  return jsx("div", {
    class: classNames("m-bars", props.class),
    children: ratingKeys.map(item => {
      const children = props.c.stats[item];
      return jsx("div", {
        class: classNames("m-bar", children >= 90 && "hi", children < 45 && "lo"),
        children: [jsx("span", {
          children: ratingNames[item]
        }), jsx("em", {
          style: cssVariables({
            "--v": children / 99,
            ...(props.than ? {
              "--t": props.than.stats[item] / 99
            } : {})
          }),
          children: [jsx("i", {}), props.than && jsx("u", {})]
        }), jsx("b", {
          class: "rl-num",
          children
        })]
      }, item);
    })
  });
}

export { AthletePortrait, RatingBars }
