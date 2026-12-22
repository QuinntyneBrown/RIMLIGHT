// Pause menu, settings and subpages. See issues 095, 019.

import { useEffect, useRef } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'

function AnimatedCount(props) {
  const ref = useRef(null);
  const ref2 = useRef(0);
  useEffect(() => {
    const current = ref2.current;
    const now = performance.now();
    let result = 0;
    const apply = value => {
      const minValue = Math.min(1, (value - now) / (props.ms ?? 260));
      const rounded = Math.round(current + (props.v - current) * (1 - (1 - minValue) ** 3));
      if (ref.current) {
        ref.current.textContent = String(rounded);
      }
      ref2.current = rounded;
      if (minValue < 1) {
        result = requestAnimationFrame(apply);
      }
    };
    result = requestAnimationFrame(apply);
    return () => cancelAnimationFrame(result);
  }, [props.v]);
  return jsx("span", {
    class: "rl-num",
    ref,
    children: props.v
  });
}

export { AnimatedCount }
