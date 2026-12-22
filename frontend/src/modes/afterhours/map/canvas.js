// City map, challenge, recruitment and ending. See issues 107, 108.

import { useGameApp, useMenuViewport } from '../../../ui/navigation/focus.js'
import { useEffect, useRef } from 'preact/hooks'
import { CityRenderer } from './renderer.js'
import { jsx } from 'preact/jsx-runtime'
import { cssVariables } from '../../../ui/shared/styles.js'

const mapSidebarWidth = 610;
const cityWidth = 1350;
const nextBlockDelayMs = 1500;
const mapSideInset = 720;
const mapMinWidth = 1150;
// Scale both canvases with the court pins, initially omit the newly won light and wait 620 ms before playing the breaker sound and starting its lighting sequence.
function CityCanvas(props) {
  const app = useGameApp();
  const viewport = useMenuViewport();
  const baseCanvasRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const rendererRef = useRef(null);
  const mapScale = Math.max(.5 * Math.min(viewport.u, viewport.h / 1080), Math.min(viewport.u, viewport.h / 1080, (viewport.w - (props.wide ? 0 : mapSideInset) * viewport.u) / mapMinWidth));
  const leftOffset = Math.max(props.wide ? -200 : -30, ((viewport.w - (props.wide ? 0 : mapSidebarWidth) * viewport.u) / mapScale - cityWidth) / 2);
  useEffect(() => {
    const cityRenderer = new CityRenderer(baseCanvasRef.current, overlayCanvasRef.current, app.courts, props.lit.filter(item => item !== props.fresh), app.profile.settings.reduceFlashing);
    rendererRef.current = cityRenderer;
    const value = props.fresh ? setTimeout(() => {
      app.audio.ui("breaker");
      cityRenderer.ignite(props.fresh, props.onLit);
    }, 620) : 0;
    return () => {
      clearTimeout(value);
      cityRenderer.dispose();
    };
  }, []);
  useEffect(() => {
    rendererRef.current?.resize(viewport.w, viewport.h, mapScale, Math.min(2, devicePixelRatio || 1), leftOffset);
  }, [viewport.w, viewport.h, mapScale, leftOffset]);
  return jsx("div", {
    class: "city",
    style: cssVariables({
      "--k": `${mapScale}px`,
      "--left": `${leftOffset * mapScale}px`
    }),
    children: [jsx("canvas", {
      ref: baseCanvasRef
    }), jsx("canvas", {
      ref: overlayCanvasRef
    }), props.children]
  });
}

export { CityCanvas, mapSidebarWidth, nextBlockDelayMs }
