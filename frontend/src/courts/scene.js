// Lazy court registry and scene lifetime. See issues 049.

import { CourtLighting, sharedSceneUniforms } from '../render/graphics.js'
import { PerspectiveCamera, Scene } from 'three'
import { disposeSceneTree } from '../render/geometry.js'
import { loadCourt } from './load.js'
import { damp, saturate } from '../match/math.js'

const risingCurve = [
  [0, 0.7],
  [0.1, 0.87],
  [0.19, 0.74],
  [0.28, 1],
]
const fallingCurve = [
  [0, 0.34],
  [0.07, 0.76],
  [0.16, 0.16],
  [0.26, 0],
]
// Serialize loads, reuse the active court only when its ID and graphics quality match, and report failures to the caller without blocking later loads.
class CourtScene {
  constructor(graphics, buildCourt = loadCourt) {
    this.buildCourt = buildCourt
    this.gfx = graphics
    this.scene.matrixAutoUpdate = false
    this.lights = new CourtLighting(this.scene, graphics.spec.shadow)
    this.frame = {
      dt: 0,
      time: 0,
      lightsOut: 0,
      lightsColor: sharedSceneUniforms.uLightsColor.value,
      hype: 0,
      camera: new PerspectiveCamera(),
      ball: {
        x: 0,
        y: 1,
        z: 0,
      },
      score: [0, 0],
      names: ['', ''],
      colors: ['#ff8a1f', '#4fc3ff'],
      shotClock: 0,
    }
  }
  scene = new Scene()
  lights
  court = null
  dark = 0
  hype = 0.2
  gentle = false
  built = null
  busy = Promise.resolve()
  wantDark = false
  flick = -1
  pulse = 0
  frame
  // Requests are serialized because every builder writes to the same scene and renderer.
  // Unloading invalidates both the pending builder and requests which have not started.
  generation = new AbortController()
  interruptedCourt = null
  load(courtId) {
    this.interruptedCourt = null
    return this.enqueue(courtId, this.generation.signal)
  }

  enqueue(courtId, signal) {
    const next = this.busy.then(() => this.raise(courtId, signal))
    this.busy = next.catch(() => {})
    return next
  }

  async raise(courtId, signal) {
    signal.throwIfAborted()
    if (this.court?.id === courtId && this.built === this.gfx.quality) return this.court

    this.release()
    sharedSceneUniforms.uMirrors.value = 1
    const before = new Set(this.scene.children)
    const quality = this.gfx.quality
    const lights = new CourtLighting(this.scene, this.gfx.spec.shadow)
    this.lights = lights
    let venue
    try {
      venue = await this.buildCourt(courtId, {
        scene: this.scene,
        renderer: this.gfx.renderer,
        lights,
        quality: this.gfx.spec,
        signal,
      })
      signal.throwIfAborted()
      if (!venue.root.parent) this.scene.add(venue.root)
      this.court = venue
      this.built = quality
      return venue
    } catch (error) {
      try {
        venue?.dispose()
      } finally {
        // A builder may already have attached its root, before supplying a handle.
        for (const node of [...this.scene.children]) if (!before.has(node)) node.removeFromParent()
        this.release()
      }
      throw error
    }
  }

  // Three registers disposal callbacks against the context that created each GPU object.
  // Release those handles during loss, before the renderer can bind the replacement context.
  // Keep the players, simulation and CPU-side geometry in place for the next draw.
  suspend(textures = new Set()) {
    const interrupted = this.court?.id ?? this.interruptedCourt
    // A pending builder owns lights tied to the lost context. Reject its result and
    // any queued requests before a late import can attach an unlit court.
    this.unload()
    this.interruptedCourt = interrupted
    this.scene.traverse((node) => {
      if (node.skeleton?.boneTexture) textures.add(node.skeleton.boneTexture)
      if (node.isInstancedMesh) node.dispose()
      // Ribbons and player labels own their maps through shader uniforms.
      const materials = Array.isArray(node.material) ? node.material : [node.material]
      for (const material of materials) {
        for (const uniform of Object.values(material?.uniforms ?? {})) {
          if (uniform?.value?.isTexture) textures.add(uniform.value)
        }
      }
    })
    for (const texture of textures) texture.dispose()
    disposeSceneTree(this.scene, textures)
  }

  rebuild() {
    const currentCourtId = this.court?.id ?? this.interruptedCourt
    if (!currentCourtId) return Promise.resolve()
    // A second reset can interrupt this build too. Only an explicit selection,
    // an unload or a successful rebuild may discard the last active court ID.
    this.built = null
    this.interruptedCourt = currentCourtId
    const { signal } = this.generation
    return this.enqueue(currentCourtId, signal).then((court) => {
      signal.throwIfAborted()
      if (court !== this.court) return
      this.interruptedCourt = null
      this.apply()
    })
  }
  apply() {
    if (this.court) {
      this.gfx.setLook(this.court.look)
      this.lights.setLook(this.court.look)
    }
  }
  unload() {
    this.interruptedCourt = null
    this.generation.abort()
    this.generation = new AbortController()
    this.release()
  }

  release() {
    if (this.court) {
      this.scene.remove(this.court.root)
      this.court.dispose()
      this.court = null
    }
    this.lights?.dispose()
    this.lights = null
    this.scene.environment = null
    this.scene.background = null
    this.scene.fog = null
    this.built = null
  }
  setDark(lightsOut, lightsColor, immediate = false) {
    if (lightsColor !== undefined) {
      sharedSceneUniforms.uLightsColor.value.set(lightsColor)
    }
    if (immediate) {
      this.wantDark = lightsOut
      this.dark = lightsOut ? 1 : 0
      this.flick = -1
      return
    }
    if (lightsOut !== this.wantDark) {
      this.wantDark = lightsOut
      this.flick = 0
    }
  }
  cheer(intensity2) {
    this.pulse = Math.max(this.pulse, intensity2)
  }
  onEvent(gameEvent) {
    this.court?.onEvent(gameEvent)
  }
  get facts() {
    return this.frame
  }
  update(deltaSeconds, timeSeconds, camera, baseHype) {
    if (this.flick >= 0 && !this.gentle) {
      const values2 = this.wantDark ? risingCurve : fallingCurve
      let dark = values2[0][1]
      for (const [item31, item32] of values2) {
        if (this.flick >= item31) {
          dark = item32
        }
      }
      this.dark = dark
      this.flick += deltaSeconds
      if (this.flick > values2[values2.length - 1][0]) {
        this.flick = -1
      }
    } else {
      this.dark = damp(this.dark, this.wantDark ? 1 : 0, 7, deltaSeconds)
      if (Math.abs(this.dark - (this.wantDark ? 1 : 0)) < 0.002) {
        this.dark = this.wantDark ? 1 : 0
      }
    }
    this.pulse = Math.max(0, this.pulse - deltaSeconds * 0.42)
    const targetHype = saturate(Math.max(baseHype, this.pulse))
    this.hype = damp(this.hype, targetHype, targetHype > this.hype ? 9 : 1.4, deltaSeconds)
    sharedSceneUniforms.uTime.value = timeSeconds
    sharedSceneUniforms.uLightsOut.value = this.dark
    sharedSceneUniforms.uHype.value = this.hype
    sharedSceneUniforms.uMirrors.value = saturate(
      sharedSceneUniforms.uMirrors.value + (this.gfx.mirrors ? deltaSeconds : -deltaSeconds) * 2.5,
    )
    this.lights?.update(this.dark)
    const frame = this.frame
    frame.dt = deltaSeconds
    frame.time = timeSeconds
    frame.lightsOut = this.dark
    frame.hype = this.hype
    frame.camera = camera
    frame.calm = this.gentle
    this.court?.update(frame)
  }
  render(camera, forceVisible = false) {
    const { scene: scene } = this
    scene.updateMatrixWorld()
    scene.matrixWorldAutoUpdate = false
    try {
      if (!(this.gfx.fx.impact > 0 && this.gfx.fx.panel.star)) {
        this.court?.preRender?.(this.gfx.renderer, scene, camera, forceVisible)
      }
      this.gfx.render(scene, camera)
    } finally {
      scene.matrixWorldAutoUpdate = true
    }
  }
}

export { CourtScene }
