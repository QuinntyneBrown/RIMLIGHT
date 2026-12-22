// Result story, statistics and rematch controls. See issues 096, 120.

import { useEffect, useRef, useState } from 'preact/hooks'
import { useChangeSubscription } from '../../navigation/focus.js'
import { BoxScore, mostValuablePlayer, standoutStats } from '../../hud/statistics.js'
import { hasBlade } from '../../hud/lines.js'
import { fitWinnerName, resultChoices, resultLockMs } from './choices.js'
import { athleteCaption, teamCaption } from '../../hud/teams.js'
import { jsx } from 'preact/jsx-runtime'
import { MatchOverlayProvider, OverlayScope } from '../pause/overlay.js'
import { AthletePortrait } from '../../shared/athletes.js'
import { fitLabel, liftDescenders } from '../../hud/typography.js'
import { awardLabel, closingLine, giveAwards, masthead, nightFromStats, writeHeadline } from './stories.js'
import { AnimatedCount } from '../../shared/counter.js'
import { MenuButton } from '../../shared/controls.js'
import { FrontPage } from './front.js'
import { getCourt } from '../../../catalog/lookups.js'
import { render } from 'preact'

let lastResultPage = "front";
function ResultsScreen(props) {
  const {
    app,
    cfg,
    mode,
    final
  } = props;
  const [value, setValue] = useState(lastResultPage);
  const apply = value13 => {
    lastResultPage = value13;
    setValue(value13);
  };
  useChangeSubscription(value13 => app.onChange(value13));
  useChangeSubscription(value13 => app.net.onChange(value13));
  const ref = useRef(performance.now());
  const [value2, setValue2] = useState(false);
  const [value3, setValue3] = useState(false);
  useEffect(() => {
    if (!value2) {
      return;
    }
    const value13 = setTimeout(() => setValue3(true), 8e3);
    return () => clearTimeout(value13);
  }, [value2]);
  const winner = final.winner;
  const loser = winner === 0 ? 1 : 0;
  const star = mostValuablePlayer(final.stats, winner);
  const value4 = hasBlade(cfg.athletes);
  const {
    head,
    rest
  } = standoutStats(final.stats[star], value4);
  const value5 = fitWinnerName(teamCaption(app, cfg, winner));
  const value6 = mode === "online" ? app.net.lobby : null;
  const value7 = value6?.seats.find(value13 => value13.kind === "human" && value13.peer === app.net.you);
  const enabled = !!value7;
  const value8 = mode !== "online" || app.net.status === "online";
  useEffect(() => {
    if (value8 && value2 && value6?.phase === "results" && value7 && !value7.ready) {
      app.net.send({
        t: "rematch"
      });
    }
  }, [value8]);
  const value9 = cfg.slots.some(item => item.team === winner) && app.match?.setup?.humans.some(value13 => value13.team === winner) !== false;
  const items = resultChoices(mode, value9, enabled);
  const values = value6?.seats.filter(value13 => value13.kind === "human" && !value13.ready && !value13.away && value13.peer !== app.net.you).map(entry => entry.name) ?? [];
  const value10 = value6?.phase === "starting" ? "Here we go" : values.length > 1 ? `Waiting for ${values.length} people` : values.length ? `Waiting for ${values[0]}` : "Any second now";
  const values2 = value2 ? [] : value6?.seats.filter(value13 => value13.kind === "human" && value13.ready && !value13.away && value13.peer !== app.net.you).map(entry => entry.name) ?? [];
  const value11 = value3 && values.length > 0 && value6?.phase === "results" && value6.hostId === app.net.you;
  const apply2 = value13 => !value8 && value13.a === "rematch" ? "Getting you back in" : value13.a !== "rematch" ? value13.label : value11 ? `Start without ${values.length > 1 ? "them" : values[0]}` : value2 ? value10 : values2.length ? `${values2.length > 1 ? `${values2.length} people want` : `${values2[0]} wants`} more` : value13.label;
  const value12 = value6 && value6.series[0] + value6.series[1] > 0 ? value6.series : null;
  const apply3 = () => performance.now() - ref.current < resultLockMs;
  const name = props.talked?.names[star];
  return jsx(OverlayScope, {
    class: "rs",
    initial: items[0].a,
    style: {
      "--c": `var(--t${winner})`,
      "--c-soft": `var(--t${winner}-soft)`,
      "--c-deep": `var(--t${winner}-deep)`,
      "--ht": `var(--htd${winner})`,
      "--edge": `var(--t${winner})`
    },
    raw: value13 => apply3() && (value13.action === "confirm" || value13.action === "start"),
    onAction: value13 => value13 !== "tabL" && value13 !== "tabR" ? false : (app.audio.ui("toggle"), apply(value === "front" ? "numbers" : "front"), true),
    children: [jsx("div", {
      class: "rs-shade"
    }), jsx("div", {
      class: "rs-light",
      children: jsx("i", {})
    }), jsx("div", {
      class: "rs-star",
      children: [jsx(AthletePortrait, {
        c: cfg.athletes[star],
        class: "rs-face"
      }), jsx("div", {
        class: "rs-head",
        children: [jsx("b", {
          children: head.n
        }), jsx("span", {
          children: head.label
        }), rest.map(item => jsx("em", {
          children: [item.n, " ", item.label]
        }, item.label))]
      }), jsx("div", {
        class: "rs-nick rl-tag",
        style: {
          "--fs": Math.min(150, fitLabel(cfg.athletes[star].nick, 520, 62, 900) * .72).toFixed(0)
        },
        children: cfg.athletes[star].nick
      }), jsx("p", {
        class: "rs-role",
        children: [awardLabel(head.of, value4), name && jsx("i", {
          children: ["a.k.a. ", name]
        })]
      }), jsx("p", {
        class: "rs-say rl-tag",
        children: liftDescenders(props.say)
      })]
    }), jsx("div", {
      class: "rs-ink",
      children: jsx("i", {})
    }), jsx("div", {
      class: "rs-main",
      "data-page": value,
      children: [jsx("header", {
        class: "rs-mast",
        children: [jsx("b", {
          children: masthead.name
        }), jsx("span", {
          children: masthead.when
        }), jsx("span", {
          children: ["No. ", props.issue, jsx("br", {}), masthead.price, jsx("br", {}), masthead.weather]
        })]
      }), jsx("h1", {
        class: "rs-name",
        style: {
          "--fs": value5.fs.toFixed(1)
        },
        "aria-label": teamCaption(app, cfg, winner),
        children: value5.lines.map(item => jsx("span", {
          "data-t": item,
          children: item
        }, item))
      }), jsx("p", {
        class: "rs-deck",
        children: props.deck
      }), jsx("div", {
        class: "rs-mid",
        children: [jsx("div", {
          class: "rs-score rl-num",
          children: [jsx("b", {
            children: jsx(AnimatedCount, {
              v: final.score[winner],
              ms: 620
            })
          }), jsx("i", {}), jsx("s", {
            children: final.score[loser]
          }), value12 && jsx("small", {
            children: [value12[winner], "–", value12[loser], " tonight"]
          }), jsx("span", {
            children: teamCaption(app, cfg, loser)
          })]
        }), jsx("ul", {
          class: "rs-told",
          children: props.moments.map(item => jsx("li", {
            children: [jsx("b", {
              class: "rl-num",
              children: item.t < 0 || item.kind === "last" ? "" : `${item.at[0]}–${item.at[1]}`
            }), jsx("span", {
              children: item.text.map((entry, index) => typeof entry == "string" ? entry : jsx("strong", {
                children: entry.name
              }, index))
            })]
          }, item.kind))
        })]
      })]
    }), jsx("div", {
      class: "rs-foot",
      children: [jsx("div", {
        class: "rs-pages",
        "data-wrap": "x",
        children: [jsx(MenuButton, {
          id: "page-front",
          class: `rs-page${value === "front" ? " is-at" : ""}`,
          snd: "toggle",
          onClick: () => apply("front"),
          children: "Front page"
        }), jsx(MenuButton, {
          id: "page-numbers",
          class: `rs-page${value === "numbers" ? " is-at" : ""}`,
          snd: "toggle",
          onClick: () => apply("numbers"),
          children: "The numbers"
        }), props.news.length > 0 && jsx("div", {
          class: "rs-news",
          children: props.news.map(item => jsx("p", {
            children: [jsx("b", {
              children: item.big
            }), item.text]
          }, item.text))
        })]
      }), jsx("div", {
        class: "rs-sheet",
        "data-page": value,
        children: value === "front" ? jsx(FrontPage, {
          cfg,
          prizes: props.prizes,
          talked: props.talked,
          to: teamCaption(app, cfg, loser),
          loser
        }) : jsx(BoxScore, {
          app,
          cfg,
          s: final,
          colors: props.colors,
          star
        })
      }, value), jsx("nav", {
        class: "rs-go",
        "data-wrap": "x",
        children: items.map((item, index) => jsx(MenuButton, {
          id: item.a,
          class: index === 0 ? "m-btn rs-first" : "m-btn",
          off: item.a === "rematch" && value2 && !value11 || !value8 && item.a !== "menu",
          onClick: () => {
            if (!apply3()) {
              if (value11 && item.a === "rematch") {
                app.net.send({
                  t: "start"
                });
                return;
              }
              if (mode === "online" && item.a === "rematch") {
                setValue2(true);
              }
              props.onPick(item.a);
            }
          },
          children: apply2(item)
        }, item.a))
      })]
    })]
  });
}
class ResultsController {
  constructor(host, env, log) {
    this.host = host;
    this.env = env;
    this.log = log;
  }
  live = false;
  get open() {
    return this.live;
  }
  show(finalState, cfg, mode, colors, localSlots, talked, news) {
    const {
      app
    } = this.env;
    const final = {
      stats: finalState.stats.map(item29 => ({
        ...item29
      })),
      score: [finalState.score[0], finalState.score[1]],
      winner: finalState.winner === 1 ? 1 : 0
    };
    const seen = new Set(localSlots.map(item29 => cfg.slots[item29]?.team));
    const value4 = (cfg.seed ^ final.score[0] * 64 + final.score[1]) >>> 0;
    const value5 = hasBlade(cfg.athletes);
    const say = closingLine(seen.size !== 1 ? "even" : seen.has(final.winner) ? "won" : "lost", value4, value5);
    const deck = writeHeadline(final.score, final.winner, this.log.behind(final.winner), [teamCaption(app, cfg, 0), teamCaption(app, cfg, 1)], getCourt(cfg.court).name, value4, value5);
    const prizes = giveAwards(final.stats, talked?.nights ?? final.stats.map(nightFromStats), final.winner, mostValuablePlayer(final.stats, final.winner), value4, value5);
    lastResultPage = "front";
    return new Promise(callback => {
      const onPick = value6 => {
        if (mode === "online" && value6 === "rematch") {
          app.net.send({
            t: "rematch"
          });
          return;
        }
        if (value6 === "lobby") {
          app.net.send({
            t: "toLobby"
          });
          return;
        }
        this.host.firstElementChild?.classList.add("is-out");
        window.setTimeout(() => {
          this.hide();
          callback(value6);
        }, this.env.calm ? 0 : 150);
      };
      this.draw({
        app,
        cfg,
        mode,
        final,
        colors,
        moments: this.log.pick(final, 3),
        news: [...(news ? [news] : []), ...this.log.news(app, value5)].slice(0, 2),
        say,
        deck,
        prizes,
        talked,
        issue: Math.max(1, app.profile.records.games),
        onPick
      });
    });
  }
  rehearse(scene, colors, winner) {
    const {
      cfg
    } = scene;
    const stats = scene.view.stats.map((item29, index16) => Object.fromEntries(Object.keys(item29).map((item30, index17) => [item30, 1 + (index16 + index17) % 5])));
    const moments = [0, 1, 2].map(item29 => ({
      kind: String(item29),
      w: 0,
      team: winner,
      text: [{
        name: athleteCaption(cfg, item29)
      }, " ended it."],
      at: [9, 11],
      t: 1
    }));
    const nights = stats.map(nightFromStats);
    const items = [teamCaption(this.env.app, cfg, 0), teamCaption(this.env.app, cfg, 1)];
    lastResultPage = winner ? "numbers" : "front";
    this.draw({
      app: this.env.app,
      cfg,
      mode: "quick",
      final: {
        stats,
        score: [21, 18],
        winner
      },
      colors,
      moments,
      news: [{
        big: "1st",
        text: "First win."
      }],
      say: "Your court tonight.",
      deck: writeHeadline([21, 18], winner, 4, items, getCourt(cfg.court).name, 1),
      prizes: giveAwards(stats, nights, winner, mostValuablePlayer(stats, winner), 1),
      talked: {
        nights,
        names: items.map(() => null),
        total: {
          ankles: 3,
          posters: 1,
          blocks: 2,
          steals: 2,
          bricks: 4,
          airs: 1,
          lights: 2
        },
        word: "That is the game. You know where to pay."
      },
      issue: 1,
      onPick: () => {}
    });
  }
  draw(value4) {
    this.live = true;
    render(jsx(MatchOverlayProvider, {
      app: value4.app,
      children: jsx(ResultsScreen, {
        ...value4
      })
    }), this.host);
  }
  hide() {
    if (this.live) {
      this.live = false;
      render(null, this.host);
    }
  }
}

export { ResultsController }
