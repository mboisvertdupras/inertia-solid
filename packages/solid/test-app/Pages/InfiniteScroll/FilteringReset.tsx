import { InfiniteScroll, useForm } from '@inertia-solid/solid'
import { debounce } from 'es-toolkit'
import { createEffect, For } from 'solid-js'
import UserCard, { User } from './UserCard'

export default (props: { users: { data: User[] }; search?: string }) => {
  const form = useForm(() => ({
    search: props.search,
  }))

  const debouncedSearch = debounce(() => {
    form.get('', {
      preserveState: true,
      replace: true,
      only: ['users', 'search'],
      reset: ['users'],
    })
  }, 250)

  createEffect(
    () => [form.data.search, props.search],
    ([formSearch, search]) => {
      if (formSearch !== search) {
        debouncedSearch()
      }
    },
  )

  const handleSearchChange = (e: InputEvent & { currentTarget: HTMLInputElement }) => {
    form.setData('search', e.currentTarget.value)
  }

  return (
    <div>
      <div style={{ 'margin-bottom': '20px', display: 'flex', gap: '10px' }}>
        <div>Current search: {props.search || 'none'}</div>
        <input value={form.data.search || ''} onInput={handleSearchChange} placeholder="Search..." />
      </div>

      <InfiniteScroll
        data="users"
        buffer={2000}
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
