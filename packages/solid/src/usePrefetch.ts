import { router, type VisitOptions } from '@inertiajs/core'
import { createSignal, onSettled } from 'solid-js'

export interface InertiaPrefetch {
  /** Getters: read them in JSX or a memo, do not destructure the object. */
  readonly lastUpdatedAt: number | null
  readonly isPrefetching: boolean
  readonly isPrefetched: boolean
  flush: () => void
}

/** Tracks the prefetch cache entry of the current page: when it was fetched, and whether a request is in flight. */
export default function usePrefetch(options: VisitOptions = {}): InertiaPrefetch {
  const cached = typeof window === 'undefined' ? null : router.getCached(window.location.pathname, options)
  const inFlight = typeof window === 'undefined' ? null : router.getPrefetching(window.location.pathname, options)

  const [lastUpdatedAt, setLastUpdatedAt] = createSignal<number | null>(cached?.staleTimestamp || null)
  const [isPrefetching, setIsPrefetching] = createSignal(inFlight !== null)
  const [isPrefetched, setIsPrefetched] = createSignal(cached !== null)

  onSettled(() => {
    const removePrefetching = router.on('prefetching', (event) => {
      if (event.detail.visit.url.pathname === window.location.pathname) {
        setIsPrefetching(true)
      }
    })

    const removePrefetched = router.on('prefetched', (event) => {
      if (event.detail.visit.url.pathname === window.location.pathname) {
        setIsPrefetching(false)
        setIsPrefetched(true)
        setLastUpdatedAt(event.detail.fetchedAt)
      }
    })

    return () => {
      removePrefetched()
      removePrefetching()
    }
  })

  return {
    get lastUpdatedAt() {
      return lastUpdatedAt()
    },
    get isPrefetching() {
      return isPrefetching()
    },
    get isPrefetched() {
      return isPrefetched()
    },
    flush: () => router.flush(window.location.pathname, options),
  }
}
