import { InfiniteScroll } from '@inertia-solid/solid'
import { For } from 'solid-js'
import { User } from './UserCard'

export default (props: { users: { data: User[] } }) => {
  return (
    <InfiniteScroll data="users" itemsElement="tbody">
      {() => (
        <table style={{ width: '100%', 'border-collapse': 'collapse' }}>
          <tbody>
            <For each={props.users.data} keyed={(user) => user.id}>
              {(user) => (
                <tr data-user-id={user().id}>
                  <td style={{ padding: '10px', border: '1px solid #ccc' }}>{user().id}</td>
                  <td style={{ padding: '10px', border: '1px solid #ccc' }}>{user().name}</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      )}
    </InfiniteScroll>
  )
}
