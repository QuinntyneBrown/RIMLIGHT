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
function OverlayScope(props) {
  const ref = useRef(null);
  const ref2 = useRef(props);
  ref2.current = props;
  useLayoutEffect(() => {
    const value = menuFocus.push(ref.current, {
      initial: props.initial,
      onBack: () => ref2.current.onBack?.(),
      onAction: value2 => ref2.current.onAction?.(value2) ?? false,
      onFocus: (first, second) => {
        const boundingClientRect = second.getBoundingClientRect();
        ref.current?.style.setProperty("--spot", `${Math.round(boundingClientRect.top + boundingClientRect.height / 2)}px`);
        ref2.current.onFocus?.(first, second);
      },
      raw: value2 => ref2.current.raw?.(value2) ?? false
    });
    ref2.current.handle?.(value);
    return () => value.pop();
  }, []);
  return jsx("div", {
    ref,
    class: `hs-layer ${props.class}`,
    style: props.style,
    children: props.children
  });
}

export { MatchOverlayProvider, OverlayScope }
