import { InfiniteScroll, router, usePage } from '@inertia-solid/solid'
import { createSignal, For } from 'solid-js'

export default (props: { users: { data: { id: number; name: string }[] } }) => {
  const page = usePage()
  const [flashEventCount, setFlashEventCount] = createSignal(0)

  router.on('flash', () => {
    setFlashEventCount((n) => n + 1)
  })

  return (
    <div>
      <span id="flash">{JSON.stringify(page.flash)}</span>
      <span id="flash-event-count">{flashEventCount()}</span>

      <InfiniteScroll data="users" style={{ display: 'grid', gap: '20px' }}>
        <For each={props.users.data} keyed={(user) => user.id}>
          {(user) => <div style={{ height: '15vh', border: '1px solid #ccc' }}>{user().name}</div>}
        </For>
      </InfiniteScroll>
    </div>
  )
}
