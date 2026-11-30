import type { JSX } from '@solidjs/web'
import { createSignal, isHydrating, onSettled, Show } from 'solid-js'
import { renderSlot, type Slot } from './slot'

export interface WhenMountedProps {
  children: Slot<undefined>
  fallback?: Slot<undefined>
}

/** Renders `fallback` on the server and while hydrating, and `children` everywhere else, remounts included. */
export default function WhenMounted(props: WhenMountedProps): JSX.Element {
  const [mounted, setMounted] = createSignal(typeof window !== 'undefined' && !isHydrating())

  onSettled(() => {
    setMounted(true)
  })

  return (
    <Show when={mounted()} fallback={renderSlot(props.fallback, undefined)}>
      {renderSlot(props.children, undefined)}
    </Show>
  )
}
