// Full screen button for the main menu and pause screen. See issue 135.

import { useEffect, useState } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'
import { MenuButton } from './controls.js'
import { MenuIcon } from './icons.js'
import { classNames } from './styles.js'

const fullscreenFocusId = 'fullscreen'
const refusedNote = 'Your browser said no. Click the button or press Enter.'

// Show the browser's actual state, which Esc and browser controls can change, and
// explain a refused request. Browsers without full screen support get no button.
// `back` is the focus ID that left and down return to.
function FullscreenButton({ app, back, class: className }) {
  const [full, setFull] = useState(() => !!document.fullscreenElement)
  const [note, setNote] = useState('')
  useEffect(() => {
    const update = () => {
      setFull(!!document.fullscreenElement)
      setNote('')
    }
    document.addEventListener('fullscreenchange', update)
    update()
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  if (!document.fullscreenEnabled) return null
  return jsx('div', {
    class: classNames('full', className),
    children: [
      jsx(MenuButton, {
        id: fullscreenFocusId,
        left: back,
        down: back,
        onClick: async () => {
          setNote('')
          if (!(await app.toggleFullscreen())) setNote(refusedNote)
        },
        children: [
          jsx(MenuIcon, { n: full ? 'shrink' : 'expand' }),
          full ? 'Exit full screen' : 'Full screen',
        ],
      }),
      jsx('p', { class: 'full-note', role: 'status', children: note }),
    ],
  })
}

export { FullscreenButton, fullscreenFocusId }
