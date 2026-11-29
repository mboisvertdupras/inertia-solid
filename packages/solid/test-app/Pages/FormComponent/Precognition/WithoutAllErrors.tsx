import { Form } from '@inertia-solid/solid'
import { Show } from 'solid-js'

export default () => {
  return (
    <div>
      <h1>Form Precognition - Array Errors</h1>

      <Form action="/precognition/with-all-errors" method="post" validationTimeout={100}>
        {(slot) => (
          <>
            <div>
              <input name="name" placeholder="Name" onBlur={() => slot.validate('name')} />
              <Show when={slot.invalid('name')}>
                <p>{slot.errors.name}</p>
              </Show>
              <Show when={slot.valid('name')}>
                <p>Name is valid!</p>
              </Show>
            </div>

            <div>
              <input name="email" placeholder="Email" onBlur={() => slot.validate('email')} />
              <Show when={slot.invalid('email')}>
                <p>{slot.errors.email}</p>
              </Show>
              <Show when={slot.valid('email')}>
                <p>Email is valid!</p>
              </Show>
            </div>

            <Show when={slot.validating}>
              <p>Validating...</p>
            </Show>
          </>
        )}
      </Form>
    </div>
  )
}
