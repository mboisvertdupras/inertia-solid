import { InfiniteScroll, Link } from '@inertia-solid/solid'
import { For } from 'solid-js'
import UserCard, { User } from './UserCard'

export default (props: { users: { data: User[] } }) => {
  return (
    <div>
      <Link href="/infinite-scroll">Go back to Links</Link>
      <InfiniteScroll
        data="users"
        style={{ display: 'grid', gap: '20px' }}
        loading={() => <div style={{ 'text-align': 'center', padding: '20px' }}>Loading...</div>}
      >
        <For each={props.users.data} keyed={(user) => user.id}>
        {(user) => <UserCard user={user()} />}
      </For>
      </InfiniteScroll>
    </div>
  )
}
