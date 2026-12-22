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
function CityCanvas(props) {
  const app = useGameApp();
  const value = useMenuViewport();
  const ref = useRef(null);
  const ref2 = useRef(null);
  const ref3 = useRef(null);
  const maxValue = Math.max(.5 * Math.min(value.u, value.h / 1080), Math.min(value.u, value.h / 1080, (value.w - (props.wide ? 0 : mapSideInset) * value.u) / mapMinWidth));
  const maxValue2 = Math.max(props.wide ? -200 : -30, ((value.w - (props.wide ? 0 : mapSidebarWidth) * value.u) / maxValue - cityWidth) / 2);
  useEffect(() => {
    const cityRenderer = new CityRenderer(ref.current, ref2.current, app.courts, props.lit.filter(item => item !== props.fresh), app.profile.settings.reduceFlashing);
    ref3.current = cityRenderer;
    const value2 = props.fresh ? setTimeout(() => {
      app.audio.ui("breaker");
      cityRenderer.ignite(props.fresh, props.onLit);
    }, 620) : 0;
    return () => {
      clearTimeout(value2);
      cityRenderer.dispose();
    };
  }, []);
  useEffect(() => {
    ref3.current?.resize(value.w, value.h, maxValue, Math.min(2, devicePixelRatio || 1), maxValue2);
  }, [value.w, value.h, maxValue, maxValue2]);
  return jsx("div", {
    class: "city",
    style: cssVariables({
      "--k": `${maxValue}px`,
      "--left": `${maxValue2 * maxValue}px`
    }),
    children: [jsx("canvas", {
      ref
    }), jsx("canvas", {
      ref: ref2
    }), props.children]
  });
}

export { CityCanvas, mapSidebarWidth, nextBlockDelayMs }
