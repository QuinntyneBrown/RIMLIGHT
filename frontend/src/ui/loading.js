// Loading pages and progress store. See issues 095, 091.

import { MenuFocusLayer, useChangeSubscription, useGameApp, useGameUiContext, useMenuViewport } from './navigation/focus.js'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'
import { classNames, cssVariables } from './shared/styles.js'
import { smoothstep } from '../match/math.js'
import { PhraseRotation } from './hud/phrases.js'
import { AthletePortrait } from './shared/athletes.js'
import { crewForAthlete } from './shared/ratings.js'
import { NowPlaying } from './music/playback.js'
import { liftDescenders } from './hud/typography.js'
import loadingSettings1 from '../data/ui/loading/loadingSettings1.json' with {type:'json'}
import loadingTable3 from '../data/ui/loading/loadingTable3.json' with {type:'json'}
import loadingSettings2 from '../data/ui/loading/loadingSettings2.json' with {type:'json'}
import loadingTable5 from '../data/ui/loading/loadingTable5.json' with {type:'json'}
import loadingTable6 from '../data/ui/loading/loadingTable6.json' with {type:'json'}

function loadingHelper1(value) {
  const value2 = useGameApp().courtImage(value.c.id);
  const [value3, setValue] = useState("");
  useEffect(() => {
    const image = new Image();
    image.onerror = () => setValue(value2);
    image.src = value2;
    return () => {
      image.onerror = null;
    };
  }, [value2]);
  if (value3 === value2) {
    return jsx(CourtPreviewImage, {
      c: value.c,
      class: "court-back"
    }, value.c.id);
  }
  return null;
}
function loadingHelper2() {
  return jsx("div", {
    class: "court-any",
    children: useGameApp().courts.map(record => jsx("span", {
      children: jsx(CourtPreviewImage, {
        c: record
      })
    }, record.id))
  });
}
const loadingTable1 = [[210, 7], [330, 15], [420, 26], [486, 42], [530, 62]];
// Layer the asynchronously decoded preview over a court-colored SVG and hide only the failed image so the illustration remains visible.
function CourtPreviewImage(props) {
  const previewSrc = useGameApp().courtImage(props.c.id);
  return jsx("span", {
    class: classNames("court-pic", props.class),
    style: cssVariables({
      "--a": props.c.palette.a,
      "--b": props.c.palette.b,
      "--ink-c": props.c.palette.ink
    }),
    children: [jsx("svg", {
      viewBox: "0 0 1600 900",
      preserveAspectRatio: "xMidYMid slice",
      "aria-hidden": "true",
      children: [loadingTable1.map(([item, item2]) => jsx("rect", {
        x: "0",
        y: item,
        width: "1600",
        height: 570 - item,
        style: {
          fill: `color-mix(in srgb, var(--a) ${item2}%, var(--ink-c))`
        }
      }, item)), jsx("path", {
        class: "town",
        d: "M0 570V452h90v-44h70v64h110v-96h64v96h136v-52h84v52h170v-34h60v-88h34v-64h12v64h34v122h150v-70h120v70h130v-128h72v90h90v38h174v98Z"
      }), jsx("rect", {
        class: "floor",
        x: "0",
        y: "566",
        width: "1600",
        height: "334"
      }), jsx("g", {
        class: "lines",
        children: [jsx("path", {
          d: "M150 606H1850M930 606 770 920M1190 606l160 314M560 606c0 210 200 300 500 300s500-90 500-300"
        }), jsx("ellipse", {
          cx: "1060",
          cy: "826",
          rx: "236",
          ry: "60"
        })]
      }), jsx("path", {
        class: "post",
        d: "M1052 604V338h16v266Z"
      }), jsx("g", {
        class: "board",
        children: [jsx("path", {
          d: "M944 214h232v146H944ZM1012 276h96v66h-96Z"
        }), jsx("path", {
          class: "ring",
          d: "M1014 366h92l-14 62h-64Z"
        })]
      })]
    }), jsx("img", {
      src: previewSrc,
      alt: "",
      draggable: false,
      decoding: "async",
      onError: value => {
        value.currentTarget.hidden = true;
      }
    }, previewSrc)]
  });
}
// Measure the span at 100 px to fit the available width and repeat the fit after pending fonts settle if the span is still connected.
function FittedMenuText(props) {
  const spanRef = useRef(null);
  const viewport = useMenuViewport();
  useLayoutEffect(() => {
    const element = spanRef.current;
    const value = props.width ? props.width * viewport.u : element.parentElement.clientWidth;
    const apply = () => {
      element.style.fontSize = "100px";
      const value2 = element.getBoundingClientRect().width || 1;
      element.style.fontSize = `${Math.min(props.max * viewport.u * (viewport.compact ? .74 : 1), value / value2 * 100)}px`;
    };
    apply();
    if (document.fonts.status !== "loaded") {
      document.fonts.ready.then(() => {
        if (element.isConnected) {
          apply();
        }
      });
    }
  }, [props.text, props.max, props.width, viewport.w, viewport.h]);
  return jsx("span", {
    ref: spanRef,
    class: `m-fit ${props.class ?? ""}`,
    children: [props.text, props.children]
  });
}
const loadingLimit1 = 15;
const loadingLimit2 = 12;
const loadingLimit3 = 9;
const loadingLimit4 = -.14;
const loadingHelper3 = ([value, value2]) => [value + (value2 - 100) * loadingLimit4, value2];
function loadingHelper4() {
  const items = ["R", "1", "M", "L", "2", "G", "H", "T"];
  const items2 = [];
  const lampX = [];
  let result = 14;
  for (const item of items) {
    if (item === "1" || item === "2") {
      lampX.push(result + loadingLimit1 / 2);
      result += loadingLimit1 + loadingLimit3;
      continue;
    }
    const value = loadingSettings1[item];
    const result2 = result;
    items2.push(value.rings.map(items4 => items4.map(([item4, item5]) => loadingHelper3([item4 + result2, item5]))));
    result += value.w + loadingLimit3;
  }
  const apply = value2 => value2.toFixed(1);
  const apply2 = items4 => `M${items4.map(([item4, item5]) => `${apply(item4)} ${apply(item5)}`).join("L")}Z`;
  const items3 = lampX.map(item4 => Array.from({
    length: 15
  }, (first, second) => loadingHelper3([item4, -loadingLimit2 + second * (100 + 2 * loadingLimit2) / 14])));
  const apply3 = (value2, value3, value4, values, value5, value6) => {
    let result3 = 0;
    for (const value7 of values) {
      const value8 = value7[0] - value2[0];
      const value9 = value7[1] - value2[1];
      const value10 = Math.hypot(value8, value9) || 1;
      const ratio = (value8 * value3 + value9 * value4) / value10;
      if (ratio <= .02) {
        continue;
      }
      let enabled = false;
      for (const item4 of value5) {
        for (let index = 0; index < item4.length && !enabled; index++) {
          if (item4[index] !== value6) {
            enabled = loadingHelper5(value2, value7, item4[index], item4[(index + 1) % item4.length]);
          }
        }
        if (enabled) {
          break;
        }
      }
      if (!enabled) {
        result3 += Math.pow(ratio, .55) / (1 + value10 * .0075);
      }
    }
    return result3 / values.length;
  };
  const options2 = {
    hot: "",
    cold: "",
    hotCore: "",
    coldCore: "",
    moon: ""
  };
  for (const item2 of items2) {
    for (const item3 of item2) {
      item3.forEach((item4, index) => {
        const value2 = item3[(index + 1) % item3.length];
        const distance = Math.hypot(value2[0] - item4[0], value2[1] - item4[1]);
        const ratio = (value2[1] - item4[1]) / distance;
        const ratio2 = -(value2[0] - item4[0]) / distance;
        const maxValue = Math.max(2, Math.round(distance / 4));
        const apply5 = value3 => [item4[0] + (value2[0] - item4[0]) * value3, item4[1] + (value2[1] - item4[1]) * value3];
        const apply6 = callback => {
          const items5 = [];
          const items6 = [];
          let enabled = false;
          for (let index2 = 0; index2 <= maxValue; index2++) {
            const value3 = apply5(index2 / maxValue);
            const value4 = callback(index2 / maxValue);
            if (value4 > .12) {
              enabled = true;
            }
            items5.push(value3);
            items6.unshift([value3[0] - ratio * value4, value3[1] - ratio2 * value4]);
          }
          if (enabled) {
            return apply2([...items5, ...items6]);
          }
          return "";
        };
        const items4 = items3.map(item5 => Array.from({
          length: maxValue + 1
        }, (first, second) => {
          const value3 = apply5(Math.min(.985, Math.max(.015, second / maxValue)));
          return apply3([value3[0] + ratio * .05, value3[1] + ratio2 * .05], ratio, ratio2, item5, item2, item4);
        }));
        ["hot", "cold"].forEach((item5, index2) => {
          const apply7 = value3 => {
            const rounded = Math.round(value3 * maxValue);
            const value4 = items4[index2][rounded];
            const value5 = items4[1 - index2][rounded];
            return value4 * smoothstep(.42, .62, value4 / (value4 + value5 + 1e-6));
          };
          options2[item5] += apply6(value3 => Math.min(6, 9 * apply7(value3)));
          options2[`${item5}Core`] += apply6(value3 => Math.max(0, Math.min(2, 6 * (apply7(value3) - .34))));
        });
        options2.moon += apply6(() => ratio2 < -.5 ? 1.5 : .75);
      });
    }
  }
  const apply4 = value2 => {
    const value3 = value2 - loadingLimit1 / 2;
    const value4 = value2 + loadingLimit1 / 2;
    const [items4, items5] = [-loadingLimit2, 100 + loadingLimit2];
    return apply2([[value3 + 3.5, items4], [value4 - 3.5, items4], [value4, items4 + 5], [value4, items5 - 5], [value4 - 3.5, items5], [value3 + 3.5, items5], [value3, items5 - 5], [value3, items4 + 5]].map(loadingHelper3));
  };
  return {
    ...options2,
    body: items2.flat().map(apply2).join(""),
    tubes: [apply4(lampX[0]), apply4(lampX[1])],
    lampX,
    w: result - loadingLimit3 + 2
  };
}
function loadingHelper5(x, y, z, w) {
  const value = y[0] - x[0];
  const value2 = y[1] - x[1];
  const value3 = w[0] - z[0];
  const value4 = w[1] - z[1];
  const value5 = value * value4 - value2 * value3;
  if (Math.abs(value5) < 1e-9) {
    return false;
  }
  const ratio = ((z[0] - x[0]) * value4 - (z[1] - x[1]) * value3) / value5;
  const ratio2 = ((z[0] - x[0]) * value2 - (z[1] - x[1]) * value) / value5;
  return ratio > 1e-4 && ratio < 1 && ratio2 > 0 && ratio2 < 1;
}
let loadingValue1 = null;
// Reuse the cached logo paths to render an SVG labelled RIMLIGHT with independently adjustable hot and cold lighting.
function RimlightWordmark(props) {
  const logoGeometry = loadingValue1 ??= loadingHelper4();
  const style = {};
  if (props.hot !== undefined) {
    style["--hot-on"] = String(props.hot);
  }
  if (props.cold !== undefined) {
    style["--cold-on"] = String(props.cold);
  }
  return jsx("svg", {
    class: `m-word ${props.class ?? ""}`,
    viewBox: `-6 -16 ${logoGeometry.w + 12} 132`,
    style,
    role: "img",
    "aria-label": "RIMLIGHT",
    children: [jsx("defs", {
      children: ["hot", "cold"].map(item => jsx("radialGradient", {
        id: `m-haze-${item}`,
        children: [jsx("stop", {
          offset: "0",
          "stop-color": `var(--${item})`,
          "stop-opacity": "0.62"
        }), jsx("stop", {
          offset: "0.3",
          "stop-color": `var(--${item})`,
          "stop-opacity": "0.26"
        }), jsx("stop", {
          offset: "0.68",
          "stop-color": `var(--${item})`,
          "stop-opacity": "0.07"
        }), jsx("stop", {
          offset: "1",
          "stop-color": `var(--${item})`,
          "stop-opacity": "0"
        })]
      }, item))
    }), ["hot", "cold"].map((item, index) => jsx("ellipse", {
      class: `m-word-haze ${item}`,
      cx: logoGeometry.lampX[index] + 7,
      cy: "50",
      rx: "250",
      ry: "150",
      fill: `url(#m-haze-${item})`
    }, item)), jsx("path", {
      class: "m-word-body",
      d: logoGeometry.body
    }), jsx("path", {
      class: "m-word-moon",
      d: logoGeometry.moon
    }), ["hot", "cold"].map((item, index) => jsx("g", {
      class: `m-word-${item}`,
      children: [jsx("path", {
        class: "glow",
        d: logoGeometry[item]
      }), jsx("path", {
        class: "rim",
        d: logoGeometry[item]
      }), jsx("path", {
        class: "core",
        d: logoGeometry[`${item}Core`]
      }), jsx("path", {
        class: "halo",
        d: logoGeometry.tubes[index]
      })]
    }, item)), logoGeometry.tubes.map((item, index) => jsx("path", {
      class: `m-word-tube ${index ? "cold" : "hot"}`,
      d: item
    }, index))]
  });
}
const loadingTable2 = [["No crying on the court.", "See rule 1."], ["There are no fouls.", "Stop asking about fouls."], ["No excuses after ten.", "It is after ten."], ["Respect your elders.", "Then cross them over."], ["Be nice.", "We are kidding."], ["Winners stay on.", "Losers stay quiet."]];
const loadingTable4 = ["signed, nobody", "the management (there is none)", "LATE FEE approves", "do not take this down again"];
const loadingTable7 = ["Close your eyes. The rim is where you left it.", "If you can’t beat them, count louder.", "Pass to whoever yells. Even if it's them.", "Fade away. Further. Further. Is that your car?", "Blame the ball. It can’t talk.", "Say you’re hurt. Then dunk.", "New shoes, new person.", "Shoot first. Find the rim later.", "Celebrate early. Beat the traffic.", "Let them score. They’ll get tired of it.", "Guard the fast one with your feelings.", "Look at the crowd. They came for you."];
// Round the progress fraction to the nearest tenth to choose how many of the ten decorative lamps to light.
function ProgressLamps(props) {
  const litCount = Math.round(props.k * 10);
  return jsx("div", {
    class: classNames("lamps", props.class),
    "aria-hidden": "true",
    children: Array.from({
      length: 10
    }, (first, second) => jsx("i", {
      class: second < litCount ? "on" : ""
    }, second))
  });
}
// Start with the first load pending and notify a snapshot of subscribers after merging each partial loading state update.
class LoadingStore {
  s = {
    on: false,
    p: 0,
    label: "",
    first: true,
    court: null
  };
  subs = new Set();
  on(listener) {
    this.subs.add(listener);
    return () => {
      this.subs.delete(listener);
    };
  }
  set(patch) {
    this.s = {
      ...this.s,
      ...patch
    };
    for (const item29 of [...this.subs]) {
      item29();
    }
  }
}
const loadingSettings3 = {
  openers: new PhraseRotation(loadingTable2),
  rules: new PhraseRotation(loadingTable3),
  flyers: new PhraseRotation(loadingTable5),
  signed: new PhraseRotation(loadingTable4),
  tips: new PhraseRotation(loadingTable6),
  advice: new PhraseRotation(loadingTable7)
};
function loadingHelper6(value) {
  const value2 = useGameApp();
  const config = useMemo(() => {
    const values = loadingSettings2[value.court];
    return {
      rules: [...loadingSettings3.openers.next(), loadingSettings3.rules.next(), loadingSettings3.rules.next(), values[Math.floor(Math.random() * values.length)], loadingSettings3.rules.next()],
      signed: loadingSettings3.signed.next(),
      flyers: [loadingSettings3.flyers.next(), loadingSettings3.flyers.next()]
    };
  }, []);
  return jsx("div", {
    class: "walk-wall",
    children: [jsx("section", {
      class: "house",
      children: [jsx("h2", {
        children: "House rules"
      }), jsx("ol", {
        children: config.rules.map((item, index) => jsx("li", {
          children: [jsx("b", {
            children: index + 1
          }), item]
        }, item))
      }), jsx("p", {
        class: "rl-tag",
        children: config.signed
      })]
    }), config.flyers.map((item, index) => jsx("section", {
      class: `flyer flyer-${index}`,
      children: [item.who && value2.portrait(item.who) && jsx("img", {
        src: value2.portrait(item.who),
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
// Render the wordmark, lamps and label until the first load fades out, then show the court screen only when loading is active and a court ID is known.
function LoadingOverlay(props) {
  useChangeSubscription(value => props.store.on(value));
  const {
    s: loading
  } = props.store;
  if (loading.first) {
    return jsx("div", {
      class: classNames("boot", !loading.on && "gone"),
      children: jsx("div", {
        class: "title-word",
        children: [jsx(RimlightWordmark, {}), jsx("div", {
          class: "title-foot",
          children: [jsx(ProgressLamps, {
            k: loading.p
          }), jsx("p", {
            children: loading.label
          })]
        })]
      })
    });
  }
  if (loading.on && loading.court) {
    return jsx(CourtLoadingScreen, {
      court: loading.court,
      p: loading.p
    });
  }
  return null;
}
// Request synchronous decoding of the foreground court image over the fallback preview and show the venue and available team portraits while loading.
function CourtLoadingScreen(props) {
  const {
    app,
    flow: menuFlow
  } = useGameUiContext();
  const {
    compact
  } = useMenuViewport();
  const [tip, advice] = useMemo(() => [loadingSettings3.tips.next(), loadingSettings3.advice.next()], []);
  const court = app.courts.find(record => record.id === props.court);
  const lobby = app.net.lobby && !menuFlow.up ? app.net.lobby : null;
  const resolveAthlete = value => lobby?.customs[value] ?? (() => {
    try {
      return app.character(value);
    } catch {
      return null;
    }
  })();
  const teamAthleteIds = menuFlow.up ? [menuFlow.up.hot, menuFlow.up.cold ?? []] : lobby ? [0, 1].map(item => lobby.seats.filter(item2 => item2.team === item).map(item2 => item2.athlete)) : [[], []];
  const [hotTeam, coldTeam] = teamAthleteIds.map(items => items.map(resolveAthlete).filter(item => item !== null));
  const renderTeam = (items, second) => jsx("ul", {
    class: `walk-three ${second}`,
    children: items.map(record => jsx("li", {
      children: [jsx(AthletePortrait, {
        c: record
      }), jsx("b", {
        children: jsx(FittedMenuText, {
          text: record.nick,
          max: compact ? 50 : 42,
          width: compact ? 200 : 224
        })
      })]
    }, record.id))
  });
  const homeCrew = crewForAthlete(app.crews, {
    crew: court.crew
  });
  return jsx(MenuFocusLayer, {
    class: "walk",
    raw: () => true,
    style: cssVariables({
      "--a": court.palette.a,
      "--ink-c": court.palette.ink,
      "--p": props.p
    }),
    children: [jsx(CourtPreviewImage, {
      c: court,
      class: "walk-bg"
    }), jsx("img", {
      class: "walk-bg",
      src: app.courtImage(court.id),
      alt: "",
      draggable: false,
      decoding: "sync",
      onError: value => {
        value.currentTarget.hidden = true;
      }
    }), jsx("div", {
      class: "walk-shade"
    }), jsx("div", {
      class: "walk-head",
      children: [jsx("p", {
        children: [court.time, jsx("i", {
          children: court.place
        })]
      }), jsx("h1", {
        children: jsx(FittedMenuText, {
          text: court.name,
          max: 250,
          width: 1180
        })
      }), menuFlow.up?.plain ? null : jsx("span", {
        class: "slice-rule",
        children: [jsx("b", {
          children: court.rule.name
        }), court.rule.text]
      }), jsx("p", {
        class: "walk-home",
        style: cssVariables({
          "--c": homeCrew?.colors.primary ?? "#fff"
        }),
        children: ["Home of ", jsx("b", {
          children: homeCrew?.name
        })]
      }), jsx(NowPlaying, {
        show: "next"
      })]
    }), coldTeam.length > 0 && !menuFlow.up?.plain && jsx(loadingHelper6, {
      court: props.court
    }), renderTeam(hotTeam, "hot"), renderTeam(coldTeam, "cold"), jsx("div", {
      class: classNames("walk-tip", !coldTeam.length && "wide"),
      children: [jsx("p", {
        children: tip
      }), jsx("p", {
        class: "rl-tag",
        children: [jsx("b", {
          children: "Bad advice:"
        }), " ", liftDescenders(advice)]
      })]
    }), jsx("i", {
      class: "walk-bar"
    })]
  });
}

export { CourtPreviewImage, FittedMenuText, LoadingOverlay, LoadingStore, ProgressLamps, RimlightWordmark, loadingHelper1, loadingHelper2 }
