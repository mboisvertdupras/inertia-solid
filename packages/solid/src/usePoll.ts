import { router, type PollOptions, type ReloadOptions } from '@inertiajs/core'
import { createSignal, onSettled } from 'solid-js'

export interface InertiaPoll {
  start: () => void
  stop: () => void
  /** Getter: read it in JSX or a memo, do not destructure the object. */
  readonly polling: boolean
}

/**
 * Reloads the page every `interval` milliseconds while the component is mounted. A function `requestOptions` is
 * called for each poll, so it can read the current state.
 */
export default function usePoll(
  interval: number,
  requestOptions: ReloadOptions | (() => ReloadOptions) = {},
  options: PollOptions = { autoStart: true },
): InertiaPoll {
  let autoStart = options.autoStart ?? true
  const [polling, setPolling] = createSignal(autoStart, { ownedWrite: true })
  let poll: ReturnType<typeof router.poll> | undefined

  onSettled(() => {
    poll = router.poll(interval, requestOptions, { ...options, autoStart })

    return () => poll?.destroy()
  })

  return {
    start() {
      autoStart = true
      poll?.start()
      setPolling(true)
    },
    stop() {
      autoStart = false
      poll?.stop()
      setPolling(false)
    },
    get polling() {
      return polling()
    },
  }
}
