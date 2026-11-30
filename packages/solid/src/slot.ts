import type { JSX } from '@solidjs/web'
import { untrack } from 'solid-js'

/** JSX, or a render function that receives the slot props. */
export type Slot<P> = JSX.Element | ((slot: P) => JSX.Element)

/**
 * Renders a slot. A render function that takes a parameter is called once, untracked, so its body is not a tracking
 * scope. A function with no parameters, such as the accessor a lone `<For>` or `<Show>` child compiles to, passes
 * through uncalled so the surrounding boundary keeps tracking it. This is the test Solid's own `Show` applies
 * (`typeof child === 'function' && child.length > 0`).
 */
export function renderSlot<P>(content: Slot<P> | undefined, slot: P): JSX.Element {
  if (typeof content !== 'function') {
    return content
  }

  return content.length > 0 ? untrack(() => content(slot)) : (content as unknown as JSX.Element)
}
