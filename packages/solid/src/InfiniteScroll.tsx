import {
  getScrollableParent,
  useInfiniteScroll,
  type InfiniteScrollActionSlotProps,
  type InfiniteScrollComponentBaseProps,
  type InfiniteScrollRef,
  type InfiniteScrollSlotProps,
  type ReloadOptions,
  type UseInfiniteScrollProps,
} from '@inertiajs/core'
import { dynamic, type JSX } from '@solidjs/web'
import { createEffect, createMemo, createSignal, createStore, flush, omit, onSettled, Show } from 'solid-js'
import { renderSlot, type Slot } from './slot'
import usePage from './usePage'

/** A CSS selector, or a getter for an element captured through a `ref` callback (read lazily, after mount). */
export type InfiniteScrollElement = string | (() => HTMLElement | null | undefined)

export interface InfiniteScrollProps
  extends InfiniteScrollComponentBaseProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof InfiniteScrollComponentBaseProps | 'children' | 'ref'> {
  children?: Slot<InfiniteScrollSlotProps>
  startElement?: InfiniteScrollElement
  endElement?: InfiniteScrollElement
  itemsElement?: InfiniteScrollElement
  previous?: Slot<InfiniteScrollActionSlotProps>
  next?: Slot<InfiniteScrollActionSlotProps>
  loading?: Slot<InfiniteScrollActionSlotProps>
  params?: ReloadOptions
  /** Receives the controls each time the scroll instance is created, once the items element exists. */
  ref?: (ref: InfiniteScrollRef) => void
}

type Side = 'previous' | 'next'

/** Props of the component that must not reach the items element. */
const componentOnlyProps = new Set<PropertyKey>([
  'data', 'buffer', 'as', 'manual', 'manualAfter', 'preserveUrl', 'reverse', 'autoScroll', 'onlyNext', 'onlyPrevious',
  'startElement', 'endElement', 'itemsElement', 'previous', 'next', 'loading', 'params', 'children', 'ref',
])

const resolveElement = (
  element: InfiniteScrollElement | undefined,
  fallback: HTMLElement | undefined,
): HTMLElement | null => {
  if (!element) {
    return fallback ?? null
  }

  return typeof element === 'string' ? document.querySelector<HTMLElement>(element) : (element() ?? null)
}

const scrollToBottom = (scrollableParent: HTMLElement | null) => {
  if (scrollableParent) {
    scrollableParent.scrollTo({ top: scrollableParent.scrollHeight, behavior: 'instant' })
  } else {
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })
  }
}

/**
 * Loads the previous and next pages of a paginated prop as the start and end triggers scroll into view. Core's
 * `useInfiniteScroll` owns the requests, the observers, the URL and the scroll position. This component owns the
 * state the slots read: one `{ loading, hasMore }` record per side and the request count.
 */
export default function InfiniteScroll(props: InfiniteScrollProps): JSX.Element {
  const page = usePage()
  let instance: UseInfiniteScrollProps | undefined
  // Seeded from the scroll props until an instance exists, then from its data manager, as React's useState seed and
  // sync are. A re-derive drafts the current store, so `loading` and `requestCount` keep their values.
  const [state, setState] = createStore(
    (draft) => {
      const scrollProp = page.scrollProps?.[props.data]
      const dataManager = instance?.dataManager

      draft.previous.hasMore = dataManager ? dataManager.hasPrevious() : !!scrollProp?.previousPage
      draft.next.hasMore = dataManager ? dataManager.hasNext() : !!scrollProp?.nextPage
    },
    { previous: { loading: false, hasMore: false }, next: { loading: false, hasMore: false }, requestCount: 0 },
  )

  // The items element is a signal so that a changed `as`, which makes `dynamic()` build a new element, re-creates the
  // scroll instance. The ref callback runs while the component renders, which is an owned scope.
  const [itemsRef, setItemsRef] = createSignal<HTMLElement | undefined>(undefined, { ownedWrite: true })
  // Counts the instances created, so the effect that enables the triggers runs again for each one.
  const [generation, setGeneration] = createSignal(0, { ownedWrite: true })
  const triggerElements: Partial<Record<Side, HTMLElement>> = {}

  const customElement = (side: Side) => (side === 'previous' ? props.startElement : props.endElement)
  const fetchSide = (side: Side) =>
    side === 'previous' ? instance?.dataManager.fetchPrevious() : instance?.dataManager.fetchNext()

  const autoLoad = createMemo(
    () => !(props.manual || ((props.manualAfter ?? 0) > 0 && state.requestCount >= (props.manualAfter ?? 0))),
  )

  const syncFromDataManager = () => {
    const dataManager = instance?.dataManager

    if (dataManager) {
      setState((draft) => {
        draft.requestCount = dataManager.getRequestCount()
        draft.previous.hasMore = dataManager.hasPrevious()
        draft.next.hasMore = dataManager.hasNext()
      })
    }
  }

  const finishRequest = (side: Side, completed: boolean) => {
    setState((draft) => {
      draft[side].loading = false
    })

    if (completed) {
      syncFromDataManager()
    }

    flush()
  }

  createEffect(
    () => ({
      data: props.data,
      fromRef: itemsRef(),
      itemsElement: props.itemsElement,
      startElement: props.startElement,
      endElement: props.endElement,
      ref: props.ref,
    }),
    ({ fromRef, itemsElement, startElement, endElement, ref }) => {
      const items = resolveElement(itemsElement, fromRef)

      if (!items) {
        return
      }

      const start = resolveElement(startElement, triggerElements.previous)
      const end = resolveElement(endElement, triggerElements.next)
      const scrollableParent = getScrollableParent(items)

      const scroll = useInfiniteScroll({
        getPropName: () => props.data,
        inReverseMode: () => props.reverse ?? false,
        shouldFetchNext: () => !props.onlyPrevious,
        shouldFetchPrevious: () => !props.onlyNext,
        shouldPreserveUrl: () => props.preserveUrl ?? false,
        getReloadOptions: () => props.params ?? {},

        getTriggerMargin: () => props.buffer ?? 0,
        getStartElement: () => start as HTMLElement,
        getEndElement: () => end as HTMLElement,
        getItemsElement: () => items,
        getScrollableParent: () => scrollableParent,

        onBeforePreviousRequest: () => setState((draft) => void (draft.previous.loading = true)),
        onBeforeNextRequest: () => setState((draft) => void (draft.next.loading = true)),
        onCompletePreviousRequest: ({ completed }) => finishRequest('previous', completed),
        onCompleteNextRequest: ({ completed }) => finishRequest('next', completed),
        onDataReset: syncFromDataManager,
      })

      instance = scroll
      syncFromDataManager()

      scroll.elementManager.setupObservers()
      scroll.elementManager.processServerLoadedElements(scroll.dataManager.getLastLoadedPage())

      setGeneration((count) => count + 1)

      const { fetchNext, fetchPrevious, hasPrevious, hasNext } = scroll.dataManager
      ref?.({ fetchNext, fetchPrevious, hasPrevious, hasNext })

      return () => {
        scroll.flush()
        instance = undefined
      }
    },
  )

  createEffect(
    () => [generation(), autoLoad(), props.onlyNext, props.onlyPrevious] as const,
    ([, auto]) => {
      if (auto) {
        instance?.elementManager.enableTriggers()
      } else {
        instance?.elementManager.disableTriggers()
      }
    },
  )

  onSettled(() => {
    if (props.autoScroll ?? props.reverse) {
      scrollToBottom(getScrollableParent(resolveElement(props.itemsElement, itemsRef())))
    }
  })

  const autoMode = (side: Side) => autoLoad() && !(side === 'previous' ? props.onlyNext : props.onlyPrevious)

  const actionSlot = (side: Side): InfiniteScrollActionSlotProps => ({
    get loading() {
      return state[side].loading
    },
    get loadingPrevious() {
      return state.previous.loading
    },
    get loadingNext() {
      return state.next.loading
    },
    fetch: () => fetchSide(side),
    get autoMode() {
      return autoMode(side)
    },
    get manualMode() {
      return !autoMode(side)
    },
    get hasMore() {
      return state[side].hasMore
    },
    get hasPrevious() {
      return state.previous.hasMore
    },
    get hasNext() {
      return state.next.hasMore
    },
  })

  const itemsSlot: InfiniteScrollSlotProps = {
    get loading() {
      return state.previous.loading || state.next.loading
    },
    get loadingPrevious() {
      return state.previous.loading
    },
    get loadingNext() {
      return state.next.loading
    },
  }

  const trigger = (side: Side) => {
    const slot = actionSlot(side)
    const content = () => (side === 'previous' ? props.previous : props.next)

    return (
      <Show when={!customElement(side)}>
        <div ref={(element) => (triggerElements[side] = element)}>
          <Show
            when={content()}
            keyed
            fallback={<Show when={state[side].loading}>{renderSlot(props.loading, slot)}</Show>}
          >
            {(value) => renderSlot(value, slot)}
          </Show>
        </div>
      </Show>
    )
  }

  const Items = dynamic(() => props.as ?? 'div')

  const elements = [
    trigger('previous'),
    <Items
      {...omit(props, (key) => componentOnlyProps.has(key))}
      ref={(element: HTMLElement) => setItemsRef(element)}
    >
      {renderSlot(props.children, itemsSlot)}
    </Items>,
    trigger('next'),
  ]

  return <>{props.reverse ? [...elements].reverse() : elements}</>
}
