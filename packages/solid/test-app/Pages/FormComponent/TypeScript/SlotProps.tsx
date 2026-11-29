// This component is used for checking the TypeScript implementation; there is no Playwright test depending on it.
import { Form } from '@inertia-solid/solid'
import { Show } from 'solid-js'

interface UserForm {
  name: string
  email: string
}

export default () => {
  return (
    <Form<UserForm> action="/users" method="post">
      {(slot) => {
        // @ts-expect-error - 'invalid_field' should not be a valid key
        console.log(slot.errors.invalid_field)

        const data: UserForm = slot.getData()
        console.log(data.name, data.email)

        slot.clearErrors('name')
        slot.clearErrors('email')
        slot.clearErrors('name', 'email')

        // @ts-expect-error - 'invalid_field' should not be a valid key
        slot.clearErrors('invalid_field')

        slot.reset('name')
        slot.reset('email')

        // @ts-expect-error - 'invalid_field' should not be a valid key
        slot.reset('invalid_field')

        slot.setError('name', 'Name is required')
        slot.setError('email', 'Email is invalid')
        slot.setError({ name: 'Name is required', email: 'Email is invalid' })

        // @ts-expect-error - 'invalid_field' should not be a valid key
        slot.setError('invalid_field', 'Error')
        // @ts-expect-error - 'invalid_field' should not be a valid key
        slot.setError({ invalid_field: 'Error' })

        slot.valid('name')
        // @ts-expect-error - 'invalid_field' should not be a valid key
        slot.valid('invalid_field')

        slot.invalid('email')
        // @ts-expect-error - 'invalid_field' should not be a valid key
        slot.invalid('invalid_field')

        return (
          <div>
            <input name="name" />
            <Show when={slot.errors.name}>
              <span>{slot.errors.name}</span>
            </Show>
            <input name="email" />
            <Show when={slot.errors.email}>
              <span>{slot.errors.email}</span>
            </Show>
            <button type="submit">Submit</button>
          </div>
        )
      }}
    </Form>
  )
}
