import type { VisitOptions } from '@inertiajs/core'
import { notImplemented } from './notImplemented'

export interface InertiaPrefetch {
  /** Getters: read them in JSX or a memo, do not destructure the object. */
  readonly lastUpdatedAt: number | null
  readonly isPrefetching: boolean
  readonly isPrefetched: boolean
  flush: () => void
}

export default function usePrefetch(_options?: VisitOptions): InertiaPrefetch {
  return notImplemented('usePrefetch')
}
