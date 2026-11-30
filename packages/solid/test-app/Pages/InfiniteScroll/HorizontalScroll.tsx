import { InfiniteScroll } from '@inertia-solid/solid'
import type { JSX } from '@solidjs/web'
import { For } from 'solid-js'
import { User } from './UserCard'

// A static style object is compiled into the template without spaces, and the spec selects on `overflow-x: scroll`.
const containerStyle: JSX.CSSProperties = { height: '120px', 'overflow-x': 'scroll', display: 'flex', width: '100vw' }

export default (props: { users: { data: User[] } }) => {
  return (
    <div style={containerStyle}>
      <InfiniteScroll
        data="users"
        style={{ display: 'flex', gap: '20px', height: '120px' }}
        loading={() => (
          <div
            style={{
              'min-width': '150px',
              height: '100px',
              display: 'flex',
              'align-items': 'center',
              'justify-content': 'center',
              border: '1px dashed #ccc',
              'margin-left': '20px',
              'margin-right': '20px',
            }}
          >
            Loading...
          </div>
        )}
      >
        <For each={props.users.data} keyed={(user) => user.id}>
          {(user) => (
            <div
              data-user-id={user().id}
              style={{
                'min-width': '200px',
                height: '100px',
                border: '1px solid #ccc',
                'background-color': '#f5f5f5',
                display: 'flex',
                'align-items': 'center',
                'justify-content': 'center',
                flex: 'none',
              }}
            >
              {user().name}
            </div>
          )}
        </For>
      </InfiniteScroll>
    </div>
  )
}
