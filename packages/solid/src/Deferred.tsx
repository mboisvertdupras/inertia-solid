import { isSameUrlWithoutQueryOrHash, partialReloadRequestsSomeProps, router } from '@inertiajs/core'
import type { JSX } from '@solidjs/web'
import { get } from 'es-toolkit/compat'
import { createMemo, createSignal, Match, onSettled, Switch, untrack } from 'solid-js'
import usePage from './usePage'

export interface DeferredSlotProps {
  readonly reloading: boolean
}

type Slot<T> = T | ((slot: DeferredSlotProps) => T)

export interface DeferredProps {
  /** Plain children, or a render function receiving `{ reloading }`. */
  children: Slot<JSX.Element>
  rescue?: Slot<JSX.Element>
  fallback: JSX.Element | (() => JSX.Element)
  data: string | string[]
}

type DeferredState = 'children' | 'rescued' | 'fallback'

/**
 * Renders `fallback` until every prop in `data` is defined, then its children. A prop the server could not resolve
 * renders `rescue`, or `fallback` without one. `reloading` is true while a partial reload of those props is in flight.
 */
export default function Deferred(props: DeferredProps): JSX.Element {
  untrack(() => {
    if (!props.data) {
      throw new Error('`<Deferred>` requires a `data` prop to be a string or array of strings')
    }

    if (!('fallback' in props)) {
      throw new Error('`<Deferred>` requires a `fallback` prop')
    }
  })

  const page = usePage()
  const [activeReloads, setActiveReloads] = createSignal<ReadonlySet<object>>(new Set())
  const keys = createMemo(() => (Array.isArray(props.data) ? props.data : [props.data]))
  const reloading = createMemo(() => activeReloads().size > 0)

  const state = createMemo<DeferredState>(() => {
    const rescued = keys().some((key) => page.rescuedProps?.includes(key))

    if (!rescued && keys().every((key) => get(page.props, key) !== undefined)) {
      return 'children'
    }

    return rescued ? 'rescued' : 'fallback'
  })

  onSettled(() => {
    const removeStartListener = router.on('start', (event) => {
      const visit = event.detail.visit

      if (
        visit.preserveState === true &&
        isSameUrlWithoutQueryOrHash(visit.url, window.location) &&
        partialReloadRequestsSomeProps(visit, keys())
      ) {
        setActiveReloads((reloads) => new Set(reloads).add(visit))
      }
    })

    const removeFinishListener = router.on('finish', (event) => {
      const visit = event.detail.visit

      setActiveReloads((reloads) => {
        if (!reloads.has(visit)) {
          return reloads
        }

        const remaining = new Set(reloads)
        remaining.delete(visit)

        return remaining
      })
    })

    return () => {
      removeStartListener()
      removeFinishListener()
    }
  })

  const slot: DeferredSlotProps = {
    get reloading() {
      return reloading()
    },
  }

  const render = (content: Slot<JSX.Element> | undefined) => {
    if (typeof content !== 'function') {
      return content
    }

    return content.length > 0 ? untrack(() => content(slot)) : (content as unknown as JSX.Element)
  }

  const renderRescued = () => {
    const rescue = props.rescue

    return rescue ? render(rescue) : render(props.fallback)
  }

  return (
    <Switch>
      <Match when={state() === 'children'}>{render(props.children)}</Match>
      <Match when={state() === 'rescued'}>{renderRescued()}</Match>
      <Match when={state() === 'fallback'}>{render(props.fallback)}</Match>
    </Switch>
  )
}
