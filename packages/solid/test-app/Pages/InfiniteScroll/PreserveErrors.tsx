import { InfiniteScroll, useForm, usePage } from '@inertia-solid/solid'
import { For, Show } from 'solid-js'
import UserCard, { User } from './UserCard'

export default (props: { users: { data: User[] } }) => {
  const page = usePage()
  const errors = () => (page.props as { errors?: { name?: string } }).errors
  const form = useForm({ name: '' })

  const submit = () => {
    form.post('/infinite-scroll/preserve-errors')
  }

  return (
    <>
      <Show when={errors()?.name}>
        <p id="page-error">{errors()?.name}</p>
      </Show>
      <Show when={form.errors.name}>
        <p id="form-error">{form.errors.name}</p>
      </Show>

      <button type="button" onClick={submit}>
        Submit
      </button>

      <InfiniteScroll
        data="users"
        style={{ display: 'grid', gap: '20px' }}
        manual
        previous={(slot) => (
          <Show when={slot.hasMore}>
            <button id="load-previous" onClick={slot.fetch}>
              {slot.loading ? 'Loading previous items...' : 'Load previous items'}
            </button>
          </Show>
        )}
        next={(slot) => (
          <Show when={slot.hasMore}>
            <button id="load-next" onClick={slot.fetch}>
              {slot.loading ? 'Loading next items...' : 'Load next items'}
            </button>
          </Show>
        )}
      >
        <For each={props.users.data} keyed={(user) => user.id}>
        {(user) => <UserCard user={user()} />}
      </For>
      </InfiniteScroll>
    </>
  )
}
