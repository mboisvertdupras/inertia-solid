import { usePoll } from '@inertia-solid/solid'

export default () => {
  const poll = usePoll(100)
  poll.stop()

  return <div id="polling">{String(poll.polling)}</div>
}
