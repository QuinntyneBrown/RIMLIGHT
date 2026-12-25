// Pause menu, settings and subpages. See issues 095, 019 and 105.

import { menuFocus, useChangeSubscription } from '../../navigation/focus.js'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { describePause, isPausePage, pauseBlurReason } from './reasons.js'
import { jsx } from 'preact/jsx-runtime'
import { actionGlyph } from '../../hud/glyphs.js'
import { MatchOverlayProvider, OverlayScope } from './overlay.js'
import { teamOf } from '../../../catalog/rules.js'
import { teamCaption } from '../../hud/teams.js'
import { WordMenu } from '../../shared/words.js'
import { FullscreenButton, fullscreenFocusId } from '../../shared/fullscreen.js'
import { Fragment, render } from 'preact'
import { BoxScore } from '../../hud/statistics.js'
import { MoveGuide } from '../../../modes/gym/guide.js'
import { ActionHints } from '../../shared/controls.js'
import { MoveList } from './moves.js'
import { PauseSettings } from './settings.js'
import { NowPlaying } from '../../music/playback.js'

function PauseMenu({ app, v: context, online, why: reason, colors }) {
  useChangeSubscription((action) => app.onChange(action))
  useChangeSubscription((action) => app.input.onChange(action))
  const [guideOpen, setGuideOpen] = useState(false)
  const [at, setAt] = useState('resume')
  const [page, setPage] = useState(null)
  const [editingSettings, setEditingSettings] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const navigation = useRef(null)
  const focusSettings = useRef(false)
  const view = context.view
  const mode = app.match?.mode ?? 'quick'
  const player = context.localAthletes[0] ?? -1
  const items = [
    {
      id: 'resume',
      word: online ? 'Back in' : 'Play on',
    },
    {
      id: 'box',
      word: 'Box score',
    },
    {
      id: 'moves',
      word: 'Moves',
    },
    {
      id: 'settings',
      word: 'Settings',
    },
    ...(app.match?.setup && mode !== 'tutorial'
      ? [
          {
            id: 'restart',
            word: 'Start over',
          },
        ]
      : []),
    ...(online && app.net.lobby?.hostId === app.net.you
      ? [
          {
            id: 'recall',
            word: 'The lobby',
          },
        ]
      : []),
    {
      id: 'quit',
      word: mode === 'tutorial' ? 'Skip class' : 'Walk off',
    },
  ]
  useLayoutEffect(() => {
    if (focusSettings.current && page === 'settings') {
      focusSettings.current = false
      navigation.current?.focus('set-music')
    }
  }, [page])
  // Focusing Moves previews the current player’s tricks. Opening it gives the
  // full guide its own input layer. Back returns here without resuming the session.
  if (guideOpen) {
    return jsx('div', {
      class: 'm-menus hs-layer',
      children: [jsx(MoveGuide, { onBack: () => setGuideOpen(false) }), jsx(ActionHints, {})],
    })
  }
  const resume = () => app.pause(false)
  const onPick = (action) => {
    if (action === 'resume') return resume()
    if (action === 'moves') {
      setAt(action)
      setConfirmation('')
      setPage(null)
      setGuideOpen(true)
      return
    }
    if (isPausePage(action)) {
      setPage(action)
      if (action === 'settings') {
        if (page === action) navigation.current?.focus('set-music')
        else focusSettings.current = true
      }
      return
    }
    if (confirmation !== action) {
      setConfirmation(action)
      setPage(null)
      return
    }
    if (action === 'restart') app.restart()
    else if (action === 'recall') {
      app.net.send({ t: 'toLobby' })
      resume()
    } else app.quit()
  }
  const prompt = confirmation
    ? confirmation === 'recall'
      ? 'Once more and it never happened.'
      : online
        ? 'Once more and you are gone.'
        : `Once more and ${view.score[0]}–${view.score[1]} never happened.`
    : at === 'restart'
      ? 'Same six, same court.'
      : at === 'recall'
        ? 'Everybody. New crews, new rules.'
        : at === 'quit'
          ? online
            ? player >= 0
              ? 'The CPU takes your spot.'
              : 'Back to the menu.'
            : mode === 'circuit'
              ? 'The block stays theirs.'
              : 'Back to the menu.'
          : ''
  const hint = (binding, label, alternate) =>
    jsx('span', {
      class: 'hs-hint',
      children: [
        jsx('span', {
          dangerouslySetInnerHTML: {
            __html: actionGlyph(app, binding) + (alternate ? actionGlyph(app, alternate) : ''),
          },
        }),
        label,
      ],
    })
  return jsx(OverlayScope, {
    class: `ps${online ? ' is-online' : ''}${page ? ' has-page' : ''}${editingSettings ? ' is-inside' : ''}`,
    initial: at,
    handle: (current) => {
      navigation.current = current
    },
    style: {
      '--edge': `var(--t${player >= 0 ? teamOf(player) : 0})`,
    },
    onBack: () => {
      if (editingSettings) {
        navigation.current?.focus('settings')
      } else {
        resume()
      }
    },
    onAction: (action) => (action !== 'start' ? false : (resume(), true)),
    onFocus: (action) => {
      setEditingSettings(action.startsWith('set-'))
      if (action === fullscreenFocusId) {
        setConfirmation('')
        return
      }
      if (!action.startsWith('set-')) {
        setAt(action)
        setConfirmation('')
        if (!menuFocus.byPointer) {
          setPage(isPausePage(action) ? action : null)
        }
      }
    },
    children: [
      jsx('div', {
        class: 'ps-shade',
        onClick: () => {
          if (reason === pauseBlurReason && !page) {
            resume()
          }
        },
      }),
      jsx('div', {
        class: 'hs-slab',
        children: jsx('i', {}),
      }),
      jsx('header', {
        class: 'ps-head',
        children: [
          jsx('h2', {
            class: 'rl-tag',
            children: online
              ? 'The game goes on'
              : reason === pauseBlurReason
                ? 'You looked away. Click the court to play on'
                : reason,
          }),
          online
            ? jsx('p', {
                children:
                  player >= 0
                    ? 'Stay a little longer and the CPU runs for you.'
                    : 'You are only watching. Take your time.',
              })
            : !context.cfg.rules.practice &&
              jsx('p', {
                children: [
                  teamCaption(app, context.cfg, 0),
                  ' ',
                  jsx('b', {
                    children: view.score[0],
                  }),
                  ', ',
                  teamCaption(app, context.cfg, 1),
                  ' ',
                  jsx('b', {
                    children: view.score[1],
                  }),
                ],
              }),
        ],
      }),
      jsx(WordMenu, {
        class: 'ps-words',
        items,
        at,
        size: online ? 98 : 120,
        onPick,
      }),
      jsx(FullscreenButton, { app, back: at, class: 'ps-full' }),
      jsx('p', {
        class: `ps-line ${confirmation ? 'is-sure' : ''}`,
        children: prompt,
      }),
      jsx('footer', {
        class: 'hs-hints',
        children: editingSettings
          ? jsx(Fragment, {
              children: [hint('left', 'Change', 'right'), hint('back', 'Done')],
            })
          : jsx(Fragment, {
              children: [
                hint('confirm', confirmation ? 'Do it' : 'Select'),
                hint('back', online ? 'Back in' : 'Play on'),
              ],
            }),
      }),
      page &&
        jsx(
          'section',
          {
            class: `ps-page ps-${page}`,
            children:
              page === 'box'
                ? jsx(BoxScore, {
                    app,
                    cfg: context.cfg,
                    s: view,
                    colors,
                  })
                : page === 'moves'
                  ? jsx(MoveList, {
                      app,
                      who: player >= 0 ? context.cfg.athletes[player] : null,
                    })
                  : jsx(PauseSettings, {
                      app,
                    }),
          },
          page,
        ),
      jsx(NowPlaying, {
        show: 'on',
      }),
    ],
  })
}
class PauseController {
  constructor(host, env) {
    this.host = host
    this.env = env
  }
  props = null
  age = 0
  get open() {
    return this.props !== null
  }
  show(view, colors) {
    const { app } = this.env
    this.props = {
      app,
      v: view,
      online: app.match?.mode === 'online',
      why: describePause(app),
      colors,
    }
    this.draw()
  }
  hide() {
    if (this.props) {
      this.props = null
      render(null, this.host)
    }
  }
  update(dt) {
    if (!(!this.props?.online || (this.age += dt) < 0.25)) {
      this.age = 0
      this.draw()
    }
  }
  draw() {
    if (this.props) {
      render(
        jsx(MatchOverlayProvider, {
          app: this.env.app,
          children: jsx(PauseMenu, {
            ...this.props,
          }),
        }),
        this.host,
      )
    }
  }
}

export { PauseController }
