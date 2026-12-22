// Loading pages and progress store. See issues 095, 091.

import { useLayoutEffect, useRef } from 'preact/hooks'
import { useMenuViewport } from '../navigation/focus.js'
import { jsx } from 'preact/jsx-runtime'

// Measure the span at 100 px to fit the available width and repeat the fit after pending fonts settle if the span is still connected.
function FittedMenuText(props) {
  const spanRef = useRef(null);
  const viewport = useMenuViewport();
  useLayoutEffect(() => {
    const element = spanRef.current;
    const value = props.width ? props.width * viewport.u : element.parentElement.clientWidth;
    const apply = () => {
      element.style.fontSize = "100px";
      const value2 = element.getBoundingClientRect().width || 1;
      element.style.fontSize = `${Math.min(props.max * viewport.u * (viewport.compact ? .74 : 1), value / value2 * 100)}px`;
    };
    apply();
    if (document.fonts.status !== "loaded") {
      document.fonts.ready.then(() => {
        if (element.isConnected) {
          apply();
        }
      });
    }
  }, [props.text, props.max, props.width, viewport.w, viewport.h]);
  return jsx("span", {
    ref: spanRef,
    class: `m-fit ${props.class ?? ""}`,
    children: [props.text, props.children]
  });
}

export { FittedMenuText }
