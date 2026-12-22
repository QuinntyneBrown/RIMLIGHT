// Frame counter and timing. See issues 041.

const titleStageOrigin = {
  x: 4.4,
  z: 1.6
};
// Yield until the next animation frame between stage preparation steps so the browser can display loading progress.
const waitForStageFrame = () => new Promise(callback => requestAnimationFrame(() => callback()));
// Once a baseline is set, show rendered and display fps, resolution and active quality for windows of 500 to under 2000 ms, adding the scene resolution when widths differ and clearing the hidden counter on switch-off.
class FrameRateCounter {
  el = document.createElement("p");
  frames = 0;
  since = 0;
  constructor(root) {
    this.el.className = "app-rate";
    this.el.hidden = true;
    this.el.setAttribute("aria-hidden", "true");
    root.append(this.el);
  }
  show(visible) {
    if (visible === this.el.hidden) {
      this.el.hidden = !visible;
      this.frames = this.since = 0;
      this.el.textContent = "";
    }
  }
  tick(nowMs, graphics, refresh) {
    if (this.el.hidden) {
      return;
    }
    this.frames++;
    const elapsedMs = nowMs - this.since;
    if (!(elapsedMs < 500)) {
      if (this.since && elapsedMs < 2e3) {
        const canvas = graphics.canvas;
        const sceneRT = graphics.sceneRT;
        const text = `${canvas.width} × ${canvas.height}`;
        this.el.textContent = `${Math.round(this.frames * 1e3 / elapsedMs)} / ${Math.round(1e3 / refresh.display)} fps   ${sceneRT.width === canvas.width ? text : `${sceneRT.width} × ${sceneRT.height} → ${text}`}   ${graphics.quality}`;
      }
      this.frames = 0;
      this.since = nowMs;
    }
  }
}

export { FrameRateCounter, titleStageOrigin, waitForStageFrame }
