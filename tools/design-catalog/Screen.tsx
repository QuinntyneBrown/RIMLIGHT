import React, { useEffect, useRef } from 'react'
import { styles, textures, artwork, assets, reference } from './artwork'

type Motion = {
  index: number
  time: number
  name: string
  pseudo?: string | null
  frames?: Keyframe[]
  timing?: KeyframeAnimationOptions
}
export type Scene = {
  slug: string
  title: string
  html: string
  root: string
  body: string
  vars: Record<string, string>
  scroll: number[][]
  drawings: [number, string][]
  motion: Motion[]
  width: number
  height: number
}
type View = { scene: Scene; animate?: boolean; navigate?: (key: string) => void }

// Draw the real controls in a clean document, isolated from the editor's theme.
// Only the 3D layer is flattened. DOM, SVG, custom properties and keyframes stay live.
export function Screen({ scene, animate = false, navigate }: View) {
  const frame = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    const host = frame.current!
    const doc = host.contentDocument!
    let alive = true
    doc.open()
    doc.write(
      '<!doctype html><html lang="en"><head><base href="' +
        reference +
        '"><style>' +
        styles +
        '*,*::before,*::after{caret-color:transparent!important;transition:none!important;scroll-behavior:auto!important}</style></head><body></body></html>',
    )
    doc.close()
    const root = doc.documentElement
    root.className = scene.root
    doc.body.className = scene.body
    const sampled =
      scene.slug.startsWith('effects-') ||
      [
        'breaker',
        'extra-calm',
        'extra-next',
        'online-rename',
        'local-entry-tape',
        'local-entry-text',
        'settings-name',
        'local-entry-invalid',
      ].includes(scene.slug)
    if (sampled && !animate) {
      const pause = doc.createElement('style')
      pause.textContent = '*, *::before, *::after {animation-play-state:paused!important}'
      doc.head.appendChild(pause)
    }
    for (const [name, value] of Object.entries({ ...textures, ...scene.vars }))
      root.style.setProperty(name, value)
    doc.body.innerHTML = scene.html.replace(/@@([a-f0-9]+)@@/g, (_, key) => artwork[key])
    // Preact emits separate text runs for the score and its caption.
    for (const el of Array.from(doc.querySelectorAll('.rs-head em'))) {
      el.replaceChildren(...(el.textContent || '').split(/^(\d+)( )/).filter(Boolean))
    }
    const nodes = Array.from(doc.body.querySelectorAll<HTMLElement>('*'))
    const images = scene.drawings.map(async ([i, id]) => {
      const canvas = nodes[i] as HTMLCanvasElement
      const img = new Image()
      img.src = assets + '/docs/design-catalog/stages/' + id + (canvas.id === 'game' ? '.webp' : '.png')
      await img.decode()
      if (alive) canvas.getContext('2d')!.drawImage(img, 0, 0)
    })
    const events = (event: KeyboardEvent) => {
      const k = event.key
      if (
        k === 'PageDown' ||
        k === 'PageUp' ||
        k === 'Escape' ||
        k === 'Enter' ||
        k === 'ArrowRight' ||
        k === 'ArrowLeft'
      ) {
        event.preventDefault()
        navigate?.(k)
      }
    }
    doc.addEventListener('keydown', events)
    doc.addEventListener('click', (e) => {
      const target = (e.target as Element).closest('button,[data-f],a')
      if (target?.localName === 'a') e.preventDefault()
      navigate?.(target?.getAttribute('data-f') || target?.textContent?.trim() || 'Enter')
    })
    const render = async () => {
      await Promise.all([
        ...images,
        ...Array.from(doc.images)
          .filter((i) => i.getAttribute('src'))
          .map((i) => i.decode()),
        doc.fonts.ready,
      ])
      if (!alive) return
      for (const [index, x, y] of scene.scroll) nodes[index]?.scrollTo(x, y)
      const animations = doc.getAnimations().filter((a) => a.timeline === doc.timeline)
      // Entrance effects without fill leave the source timeline once complete.
      // Finish them before seeking the effects still present at capture.
      if (!animate && !scene.slug.startsWith('effects-'))
        for (const a of animations) {
          const end = a.effect?.getComputedTiming().endTime
          a.pause()
          a.currentTime = typeof end === 'number' && Number.isFinite(end) ? end : 725
        }
      for (const m of scene.motion) {
        const el = nodes[m.index]
        if (!el) continue
        const a = m.frames
          ? el.animate(m.frames, {
              ...m.timing,
              iterations: m.timing?.iterations === -1 ? Infinity : m.timing?.iterations,
            })
          : animations.find(
              (a) =>
                (a as CSSAnimation).animationName === m.name &&
                (a.effect as KeyframeEffect)?.target === el &&
                ((a.effect as KeyframeEffect)?.pseudoElement || null) === (m.pseudo || null),
            )
        if (a && !animate) {
          a.pause()
          a.currentTime = m.time
        }
      }
      if (animate) for (const a of animations) a.currentTime = 0
      if (sampled && !animate) await Promise.all(animations.map((a) => a.ready))
      // The scoreboard enters on a separate compositor layer before tip-off.
      const scoreboard = doc.querySelector<HTMLElement>('.sb')
      if (!animate && scene.slug === 'live-intro' && scoreboard) {
        scoreboard.style.willChange = 'transform'
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        scoreboard.style.removeProperty('will-change')
      }
      await doc.fonts.ready
      if (alive) host.dataset.ready = scene.slug
    }
    render().catch((e) => {
      if (alive) host.dataset.error = String(e)
    })
    return () => {
      alive = false
      delete host.dataset.ready
      delete host.dataset.error
    }
  }, [scene, animate, navigate])
  const fixed = scene.width !== 1280
  return (
    <main style={{ background: '#0b0a12', position: 'fixed', inset: 0 }}>
      <iframe
        ref={frame}
        title={scene.title}
        style={{
          display: 'block',
          border: 0,
          position: 'fixed',
          inset: 0,
          margin: 'auto',
          width: fixed ? 'min(' + scene.width + 'px,100%)' : '100%',
          height: fixed ? 'min(' + scene.height + 'px,100%)' : '100%',
          background: '#0b0a12',
        }}
      />
    </main>
  )
}
