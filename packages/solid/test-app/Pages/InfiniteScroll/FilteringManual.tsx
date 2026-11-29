import { InfiniteScroll, useForm } from '@inertia-solid/solid'
import { debounce } from 'es-toolkit'
import { createEffect, For } from 'solid-js'
import UserCard, { User } from './UserCard'

interface Props {
  users: { data: User[] }
  search?: string
}

export default (props: Props) => {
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
        style={{ display: 'grid', gap: '20px' }}
        manual
        previous={(slot) => (
        <>
          <p>Has more previous items: {slot.hasMore.toString()}</p>
          <button onClick={slot.fetch}>{slot.loading ? 'Loading previous items...' : 'Load previous items'}</button>
        </>
      )}
      next={(slot) => (
        <>
          <p>Has more next items: {slot.hasMore.toString()}</p>
          <button onClick={slot.fetch}>{slot.loading ? 'Loading next items...' : 'Load next items'}</button>
        </>
      )}
      >
        <For each={props.users.data} keyed={(user) => user.id}>
        {(user) => <UserCard user={user()} />}
      </For>
      </InfiniteScroll>
    </div>
  )
}
