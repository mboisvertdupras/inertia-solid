import { InfiniteScroll } from '@inertia-solid/solid'
import { For } from 'solid-js'
import { User } from './UserCard'

export default (props: { users: { data: User[] } }) => {
  return (
    <div style={{ 'overflow-x': 'hidden' }}>
      <InfiniteScroll data="users">
        <For each={props.users.data} keyed={(user) => user.id}>
          {(user) => (
            <div data-user-id={user().id}>
              <div>{user().name}</div>
            </div>
          )}
        </For>
      </InfiniteScroll>
    </div>
  )
}
