import { router, type VisitOptions } from '@inertiajs/core'
import { createStore, merge, onSettled } from 'solid-js'

export interface InertiaPrefetch {
  /** Getters: read them in JSX or a memo, do not destructure the object. */
  readonly lastUpdatedAt: number | null
  readonly isPrefetching: boolean
  readonly isPrefetched: boolean
  flush: () => void
}

interface PrefetchState {
  lastUpdatedAt: number | null
  isPrefetching: boolean
  isPrefetched: boolean
}

const currentPath = () => window.location.pathname

/** What core's prefetch cache holds for the current page. A server render has no page, so it holds nothing. */
function readCache(options: VisitOptions): PrefetchState {
  if (typeof window === 'undefined') {
    return { lastUpdatedAt: null, isPrefetching: false, isPrefetched: false }
  }

  const cached = router.getCached(currentPath(), options)

  return {
    lastUpdatedAt: cached?.staleTimestamp || null,
    isPrefetching: router.getPrefetching(currentPath(), options) !== null,
    isPrefetched: cached !== null,
  }
}

/** Tracks the prefetch cache entry of the current page: when it was fetched, and whether a request is in flight. */
export default function usePrefetch(options: VisitOptions = {}): InertiaPrefetch {
  const [state, setState] = createStore(readCache(options))

  onSettled(() => {
    const stopPrefetching = router.on('prefetching', ({ detail }) => {
      if (detail.visit.url.pathname === currentPath()) {
        setState((draft) => {
          draft.isPrefetching = true
        })
      }
    })
    const stopPrefetched = router.on('prefetched', ({ detail }) => {
      if (detail.visit.url.pathname === currentPath()) {
        setState((draft) => {
          draft.isPrefetching = false
          draft.isPrefetched = true
          draft.lastUpdatedAt = detail.fetchedAt
        })
      }
    })

    return () => {
      stopPrefetching()
      stopPrefetched()
    }
  })

  return merge(state, { flush: () => router.flush(currentPath(), options) })
}
