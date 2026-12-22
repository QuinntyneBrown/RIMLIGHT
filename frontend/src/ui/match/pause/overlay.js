// Pause menu, settings and subpages. See issues 095, 019.

import { jsx } from 'preact/jsx-runtime'
import { GameUiContext, menuFocus } from '../../navigation/focus.js'
import { useLayoutEffect, useRef } from 'preact/hooks'

// Provide the app to the pause and results subtrees mounted in their own Preact hosts without carrying over menu navigation or flow state.
const MatchOverlayProvider = props => jsx(GameUiContext.Provider, {
  value: {
    app: props.app
  },
  children: props.children
});
// Push one navigation layer per mount, dispatch to the latest handlers and center the highlight vertically on the focused element until the layer is popped.
function OverlayScope(props) {
  const layerRef = useRef(null);
  const latestPropsRef = useRef(props);
  latestPropsRef.current = props;
  useLayoutEffect(() => {
    const value = menuFocus.push(layerRef.current, {
      initial: props.initial,
      onBack: () => latestPropsRef.current.onBack?.(),
      onAction: value2 => latestPropsRef.current.onAction?.(value2) ?? false,
      onFocus: (first, second) => {
        const boundingClientRect = second.getBoundingClientRect();
        layerRef.current?.style.setProperty("--spot", `${Math.round(boundingClientRect.top + boundingClientRect.height / 2)}px`);
        latestPropsRef.current.onFocus?.(first, second);
      },
      raw: value2 => latestPropsRef.current.raw?.(value2) ?? false
    });
    latestPropsRef.current.handle?.(value);
    return () => value.pop();
  }, []);
  return jsx("div", {
    ref: layerRef,
    class: `hs-layer ${props.class}`,
    style: props.style,
    children: props.children
  });
}

export { MatchOverlayProvider, OverlayScope }
