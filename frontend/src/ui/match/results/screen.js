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
// Allow page changes during the 700 ms action guard and let the online host start without unready peers eight seconds after requesting a rematch.
function ResultsScreen(props) {
  const {
    app,
    cfg: config,
    mode,
    final: finalState
  } = props;
  const [page, setPage] = useState(lastResultPage);
  const selectPage = value => {
    lastResultPage = value;
    setPage(value);
  };
  useChangeSubscription(value => app.onChange(value));
  useChangeSubscription(value => app.net.onChange(value));
  const openedAtMsRef = useRef(performance.now());
  const [requestedRematch, setRequestedRematch] = useState(false);
  const [waitExpired, setWaitExpired] = useState(false);
  useEffect(() => {
    if (!requestedRematch) {
      return;
    }
    const value = setTimeout(() => setWaitExpired(true), 8e3);
    return () => clearTimeout(value);
  }, [requestedRematch]);
  const winningTeam = finalState.winner;
  const losingTeam = winningTeam === 0 ? 1 : 0;
  const featuredIndex = mostValuablePlayer(finalState.stats, winningTeam);
  const hasBlade2 = hasBlade(config.athletes);
  const {
    head: headlineStat,
    rest: supportingStats
  } = standoutStats(finalState.stats[featuredIndex], hasBlade2);
  const winnerNameLayout = fitWinnerName(teamCaption(app, config, winningTeam));
  const lobby = mode === "online" ? app.net.lobby : null;
  const localSeat = lobby?.seats.find(value => value.kind === "human" && value.peer === app.net.you);
  const hasLocalSeat = !!localSeat;
  const connectionReady = mode !== "online" || app.net.status === "online";
  useEffect(() => {
    if (connectionReady && requestedRematch && lobby?.phase === "results" && localSeat && !localSeat.ready) {
      app.net.send({
        t: "rematch"
      });
    }
  }, [connectionReady]);
  const humanTeamWon = config.slots.some(item => item.team === winningTeam) && app.match?.setup?.humans.some(value => value.team === winningTeam) !== false;
  const actions = resultChoices(mode, humanTeamWon, hasLocalSeat);
  const unreadyPeerNames = lobby?.seats.filter(value => value.kind === "human" && !value.ready && !value.away && value.peer !== app.net.you).map(entry => entry.name) ?? [];
  const waitingLabel = lobby?.phase === "starting" ? "Here we go" : unreadyPeerNames.length > 1 ? `Waiting for ${unreadyPeerNames.length} people` : unreadyPeerNames.length ? `Waiting for ${unreadyPeerNames[0]}` : "Any second now";
  const readyPeerNames = requestedRematch ? [] : lobby?.seats.filter(value => value.kind === "human" && value.ready && !value.away && value.peer !== app.net.you).map(entry => entry.name) ?? [];
  const canStartWithoutPeers = waitExpired && unreadyPeerNames.length > 0 && lobby?.phase === "results" && lobby.hostId === app.net.you;
  const actionLabel = value => !connectionReady && value.a === "rematch" ? "Getting you back in" : value.a !== "rematch" ? value.label : canStartWithoutPeers ? `Start without ${unreadyPeerNames.length > 1 ? "them" : unreadyPeerNames[0]}` : requestedRematch ? waitingLabel : readyPeerNames.length ? `${readyPeerNames.length > 1 ? `${readyPeerNames.length} people want` : `${readyPeerNames[0]} wants`} more` : value.label;
  const seriesScore = lobby && lobby.series[0] + lobby.series[1] > 0 ? lobby.series : null;
  const isActionGuardActive = () => performance.now() - openedAtMsRef.current < resultLockMs;
  const featuredAlias = props.talked?.names[featuredIndex];
  return jsx(OverlayScope, {
    class: "rs",
    initial: actions[0].a,
    style: {
      "--c": `var(--t${winningTeam})`,
      "--c-soft": `var(--t${winningTeam}-soft)`,
      "--c-deep": `var(--t${winningTeam}-deep)`,
      "--ht": `var(--htd${winningTeam})`,
      "--edge": `var(--t${winningTeam})`
    },
    raw: value => isActionGuardActive() && (value.action === "confirm" || value.action === "start"),
    onAction: value => value !== "tabL" && value !== "tabR" ? false : (app.audio.ui("toggle"), selectPage(page === "front" ? "numbers" : "front"), true),
    children: [jsx("div", {
      class: "rs-shade"
    }), jsx("div", {
      class: "rs-light",
      children: jsx("i", {})
    }), jsx("div", {
      class: "rs-star",
      children: [jsx(AthletePortrait, {
        c: config.athletes[featuredIndex],
        class: "rs-face"
      }), jsx("div", {
        class: "rs-head",
        children: [jsx("b", {
          children: headlineStat.n
        }), jsx("span", {
          children: headlineStat.label
        }), supportingStats.map(item => jsx("em", {
          children: [item.n, " ", item.label]
        }, item.label))]
      }), jsx("div", {
        class: "rs-nick rl-tag",
        style: {
          "--fs": Math.min(150, fitLabel(config.athletes[featuredIndex].nick, 520, 62, 900) * .72).toFixed(0)
        },
        children: config.athletes[featuredIndex].nick
      }), jsx("p", {
        class: "rs-role",
        children: [awardLabel(headlineStat.of, hasBlade2), featuredAlias && jsx("i", {
          children: ["a.k.a. ", featuredAlias]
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
      "data-page": page,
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
          "--fs": winnerNameLayout.fs.toFixed(1)
        },
        "aria-label": teamCaption(app, config, winningTeam),
        children: winnerNameLayout.lines.map(item => jsx("span", {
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
              v: finalState.score[winningTeam],
              ms: 620
            })
          }), jsx("i", {}), jsx("s", {
            children: finalState.score[losingTeam]
          }), seriesScore && jsx("small", {
            children: [seriesScore[winningTeam], "–", seriesScore[losingTeam], " tonight"]
          }), jsx("span", {
            children: teamCaption(app, config, losingTeam)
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
          class: `rs-page${page === "front" ? " is-at" : ""}`,
          snd: "toggle",
          onClick: () => selectPage("front"),
          children: "Front page"
        }), jsx(MenuButton, {
          id: "page-numbers",
          class: `rs-page${page === "numbers" ? " is-at" : ""}`,
          snd: "toggle",
          onClick: () => selectPage("numbers"),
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
        "data-page": page,
        children: page === "front" ? jsx(FrontPage, {
          cfg: config,
          prizes: props.prizes,
          talked: props.talked,
          to: teamCaption(app, config, losingTeam),
          loser: losingTeam
        }) : jsx(BoxScore, {
          app,
          cfg: config,
          s: finalState,
          colors: props.colors,
          star: featuredIndex
        })
      }, page), jsx("nav", {
        class: "rs-go",
        "data-wrap": "x",
        children: actions.map((item, index) => jsx(MenuButton, {
          id: item.a,
          class: index === 0 ? "m-btn rs-first" : "m-btn",
          off: item.a === "rematch" && requestedRematch && !canStartWithoutPeers || !connectionReady && item.a !== "menu",
          onClick: () => {
            if (!isActionGuardActive()) {
              if (canStartWithoutPeers && item.a === "rematch") {
                app.net.send({
                  t: "start"
                });
                return;
              }
              if (mode === "online" && item.a === "rematch") {
                setRequestedRematch(true);
              }
              props.onPick(item.a);
            }
          },
          children: actionLabel(item)
        }, item.a))
      })]
    })]
  });
}
// Copy final stats and score, derive a story seed from the match seed and score, and keep the overlay open for online rematch and lobby messages.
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
    const resultSnapshot = {
      stats: finalState.stats.map(item26 => ({
        ...item26
      })),
      score: [finalState.score[0], finalState.score[1]],
      winner: finalState.winner === 1 ? 1 : 0
    };
    const localTeams = new Set(localSlots.map(item26 => cfg.slots[item26]?.team));
    const storySeed = (cfg.seed ^ resultSnapshot.score[0] * 64 + resultSnapshot.score[1]) >>> 0;
    const hasBlade2 = hasBlade(cfg.athletes);
    const outcomeQuip = closingLine(localTeams.size !== 1 ? "even" : localTeams.has(resultSnapshot.winner) ? "won" : "lost", storySeed, hasBlade2);
    const headline = writeHeadline(resultSnapshot.score, resultSnapshot.winner, this.log.behind(resultSnapshot.winner), [teamCaption(app, cfg, 0), teamCaption(app, cfg, 1)], getCourt(cfg.court).name, storySeed, hasBlade2);
    const awards = giveAwards(resultSnapshot.stats, talked?.nights ?? resultSnapshot.stats.map(nightFromStats), resultSnapshot.winner, mostValuablePlayer(resultSnapshot.stats, resultSnapshot.winner), storySeed, hasBlade2);
    lastResultPage = "front";
    return new Promise(callback => {
      const onPick = value4 => {
        if (mode === "online" && value4 === "rematch") {
          app.net.send({
            t: "rematch"
          });
          return;
        }
        if (value4 === "lobby") {
          app.net.send({
            t: "toLobby"
          });
          return;
        }
        this.host.firstElementChild?.classList.add("is-out");
        window.setTimeout(() => {
          this.hide();
          callback(value4);
        }, this.env.calm ? 0 : 150);
      };
      this.draw({
        app,
        cfg,
        mode,
        final: resultSnapshot,
        colors,
        moments: this.log.pick(resultSnapshot, 3),
        news: [...(news ? [news] : []), ...this.log.news(app, hasBlade2)].slice(0, 2),
        say: outcomeQuip,
        deck: headline,
        prizes: awards,
        talked,
        issue: Math.max(1, app.profile.records.games),
        onPick
      });
    });
  }
  rehearse(scene, colors, winner) {
    const {
      cfg: config
    } = scene;
    const sampleStats = scene.view.stats.map((item26, index16) => Object.fromEntries(Object.keys(item26).map((item27, index17) => [item27, 1 + (index16 + index17) % 5])));
    const sampleMoments = [0, 1, 2].map(item26 => ({
      kind: String(item26),
      w: 0,
      team: winner,
      text: [{
        name: athleteCaption(config, item26)
      }, " ended it."],
      at: [9, 11],
      t: 1
    }));
    const sampleAthleteSummaries = sampleStats.map(nightFromStats);
    const teamNames2 = [teamCaption(this.env.app, config, 0), teamCaption(this.env.app, config, 1)];
    lastResultPage = winner ? "numbers" : "front";
    this.draw({
      app: this.env.app,
      cfg: config,
      mode: "quick",
      final: {
        stats: sampleStats,
        score: [21, 18],
        winner
      },
      colors,
      moments: sampleMoments,
      news: [{
        big: "1st",
        text: "First win."
      }],
      say: "Your court tonight.",
      deck: writeHeadline([21, 18], winner, 4, teamNames2, getCourt(config.court).name, 1),
      prizes: giveAwards(sampleStats, sampleAthleteSummaries, winner, mostValuablePlayer(sampleStats, winner), 1),
      talked: {
        nights: sampleAthleteSummaries,
        names: teamNames2.map(() => null),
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
  draw(props) {
    this.live = true;
    render(jsx(MatchOverlayProvider, {
      app: props.app,
      children: jsx(ResultsScreen, {
        ...props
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
