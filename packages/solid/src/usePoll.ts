import type { PollOptions, ReloadOptions } from '@inertiajs/core'
import { notImplemented } from './notImplemented'

export interface InertiaPoll {
  start: () => void
  stop: () => void
  /** Getter: read it in JSX or a memo, do not destructure the object. */
  readonly polling: boolean
}

export default function usePoll(
  _interval: number,
  _requestOptions?: ReloadOptions | (() => ReloadOptions),
  _options?: PollOptions,
): InertiaPoll {
  return notImplemented('usePoll')
}
