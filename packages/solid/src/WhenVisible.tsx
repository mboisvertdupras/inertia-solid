import { router, type ReloadOptions } from '@inertiajs/core'
import { dynamic, type JSX } from '@solidjs/web'
import { get } from 'es-toolkit/compat'
import { createEffect, createMemo, createSignal, Show } from 'solid-js'
import { renderSlot, type Slot } from './slot'
import usePage from './usePage'

export interface WhenVisibleSlotProps {
  /** Getter: true while a reload this component started is in flight. */
  readonly fetching: boolean
}

export interface WhenVisibleProps {
  /** Plain children, or a render function receiving `{ fetching }`. */
  children: Slot<WhenVisibleSlotProps>
  fallback?: JSX.Element | (() => JSX.Element)
  data?: string | string[]
  params?: ReloadOptions
  buffer?: number
  as?: string
  always?: boolean
}

/**
 * Renders `fallback` until it scrolls into view, then reloads `data` and renders its children. With `always` it
 * reloads every time it becomes visible, and stays in its wrapper element.
 */
export default function WhenVisible(props: WhenVisibleProps): JSX.Element {
  const page = usePage()
  const keys = createMemo(() => (props.data ? (Array.isArray(props.data) ? props.data : [props.data]) : []))
  const [loaded, setLoaded] = createSignal(
    () => keys().length > 0 && keys().every((key) => get(page.props, key) !== undefined),
  )
  const [fetching, setFetching] = createSignal(false)
  let inFlight = false
  // A signal, so that a changed `as`, which makes `dynamic()` build a new element, moves the observer to it. The ref
  // callback runs while the component renders, which is an owned scope.
  const [wrapper, setWrapper] = createSignal<HTMLElement | undefined>(undefined, { ownedWrite: true })

  const reloadParams = (): ReloadOptions => ({
    preserveErrors: true,
    ...props.params,
    ...(props.data ? { only: keys() } : {}),
  })

  createEffect(
    () => [wrapper(), props.always ?? false, loaded(), props.buffer] as const,
    ([element, always, isLoaded, buffer]) => {
      if (!element || (isLoaded && !always)) {
        return
      }

      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries[0].isIntersecting || inFlight || (!always && isLoaded)) {
            return
          }

          inFlight = true
          setFetching(true)

          const params = reloadParams()

          router.reload({
            ...params,
            onStart: (visit) => {
              inFlight = true
              setFetching(true)
              params.onStart?.(visit)
            },
            onFinish: (visit) => {
              setLoaded(true)
              inFlight = false
              setFetching(false)
              params.onFinish?.(visit)
            },
          })
        },
        { rootMargin: `${buffer || 0}px` },
      )

      observer.observe(element)

      return () => observer.disconnect()
    },
  )

  const slot: WhenVisibleSlotProps = {
    get fetching() {
      return fetching()
    },
  }

  const Wrapper = dynamic(() => props.as ?? 'div')

  return (
    <Show when={props.always || !loaded()} fallback={renderSlot(props.children, slot)}>
      <Wrapper ref={(element: HTMLElement) => setWrapper(element)}>
        <Show when={loaded()} fallback={renderSlot(props.fallback, slot)}>
          {renderSlot(props.children, slot)}
        </Show>
      </Wrapper>
    </Show>
  )
}
