import { InfiniteScroll } from '@inertia-solid/solid'
import { createSignal, flush, For, onSettled, Show } from 'solid-js'
import UserCard, { User } from './UserCard'

const LifecycleMarker = () => {
  onSettled(() => {
    console.log('marker mounted')
    return () => console.log('marker destroyed')
  })
  return null
}

export default (props: { users: { data: User[] } }) => {
  const [show, setShow] = createSignal(false)
  const [cycleCount, setCycleCount] = createSignal(0)

  const cycleMount = () => {
    setShow(true)
    flush()
    setShow(false)
    setCycleCount((c) => c + 1)
  }

  return (
    <div>
      <button onClick={cycleMount}>Cycle Mount</button>
      <p id="cycle-count">Cycles: {cycleCount()}</p>

      <Show when={show()}>
        <LifecycleMarker />
        <InfiniteScroll data="users" style={{ display: 'grid', gap: '20px' }}>
          <For each={props.users.data} keyed={(user) => user.id}>
            {(user) => <UserCard user={user()} />}
          </For>
        </InfiniteScroll>
      </Show>
    </div>
  )
}
