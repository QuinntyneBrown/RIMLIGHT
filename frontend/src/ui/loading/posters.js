// Loading pages and progress store. See issues 095, 091.

import { PhraseRotation } from '../hud/phrases.js'
import { badAdvice, courtNotices, flyers, playingTips, posterOpeners, signatures, streetNotices } from './notices.js'
import { useGameApp } from '../navigation/focus.js'
import { useMemo } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'

const noticeRotations = {
  openers: new PhraseRotation(posterOpeners),
  rules: new PhraseRotation(streetNotices),
  flyers: new PhraseRotation(flyers),
  signed: new PhraseRotation(signatures),
  tips: new PhraseRotation(playingTips),
  advice: new PhraseRotation(badAdvice)
};
// Choose house rules, a court-specific line, a signature and two flyers once per mount so loading progress does not reshuffle the board.
function LoadingPosters(props) {
  const app = useGameApp();
  const notices = useMemo(() => {
    const values = courtNotices[props.court];
    return {
      rules: [...noticeRotations.openers.next(), noticeRotations.rules.next(), noticeRotations.rules.next(), values[Math.floor(Math.random() * values.length)], noticeRotations.rules.next()],
      signed: noticeRotations.signed.next(),
      flyers: [noticeRotations.flyers.next(), noticeRotations.flyers.next()]
    };
  }, []);
  return jsx("div", {
    class: "walk-wall",
    children: [jsx("section", {
      class: "house",
      children: [jsx("h2", {
        children: "House rules"
      }), jsx("ol", {
        children: notices.rules.map((item, index) => jsx("li", {
          children: [jsx("b", {
            children: index + 1
          }), item]
        }, item))
      }), jsx("p", {
        class: "rl-tag",
        children: notices.signed
      })]
    }), notices.flyers.map((item, index) => jsx("section", {
      class: `flyer flyer-${index}`,
      children: [item.who && app.portrait(item.who) && jsx("img", {
        src: app.portrait(item.who),
        alt: ""
      }), jsx("h3", {
        children: item.head
      }), jsx("p", {
        children: item.text
      }), item.foot && jsx("small", {
        children: item.foot
      }), jsx("i", {})]
    }, item.head))]
  });
}

export { LoadingPosters, noticeRotations }
