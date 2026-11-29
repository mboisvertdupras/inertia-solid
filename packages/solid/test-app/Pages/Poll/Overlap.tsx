import type { PollOptions } from '@inertiajs/core'
import { usePoll } from '@inertia-solid/solid'
import { untrack } from 'solid-js'

export default (props: { mode: string; time: number }) => {
  const params = new URLSearchParams(window.location.search)
  const interval = parseInt(params.get('interval') || '200')

  const options: PollOptions = {}

  const mode = untrack(() => props.mode)

  if (mode === 'overlap' || mode === 'cancel' || mode === 'rest') {
    options.mode = mode
  }

  if (params.get('keepAlive') === '1') {
    options.keepAlive = true
  }

  const background = params.get('background')

  if (background === 'throttle' || background === 'pause' || background === 'continue') {
    options.background = background
  }

  const poll = usePoll(interval, {}, options)

  return (
    <div>
      <span id="mode">{props.mode}</span>
      <span id="time">{props.time}</span>
      <button onClick={poll.stop}>Stop</button>
      <button onClick={poll.start}>Start</button>
    </div>
  )
}
