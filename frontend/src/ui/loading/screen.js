// Loading pages and progress store. See issues 095, 091.

import { MenuFocusLayer, useChangeSubscription, useGameUiContext, useMenuViewport } from '../navigation/focus.js'
import { jsx } from 'preact/jsx-runtime'
import { classNames, cssVariables } from '../shared/styles.js'
import { RimlightWordmark } from '../shared/wordmark.js'
import { ProgressLamps } from './progress.js'
import { useMemo } from 'preact/hooks'
import { LoadingPosters, noticeRotations } from './posters.js'
import { AthletePortrait } from '../shared/athletes.js'
import { FittedMenuText } from '../shared/fitted.js'
import { crewForAthlete } from '../shared/ratings.js'
import { CourtPreviewImage } from '../shared/court-preview.js'
import { NowPlaying } from '../music/playback.js'
import { liftDescenders } from '../hud/typography.js'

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
  const [tip, advice] = useMemo(() => [noticeRotations.tips.next(), noticeRotations.advice.next()], []);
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
    }), coldTeam.length > 0 && !menuFlow.up?.plain && jsx(LoadingPosters, {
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

export { LoadingOverlay }
