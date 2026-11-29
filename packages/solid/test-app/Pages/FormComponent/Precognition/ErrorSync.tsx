import { Form } from '@inertia-solid/solid'
import { Show } from 'solid-js'

export default () => {
  return (
    <div>
      <h1>Precognition Error Sync Test</h1>

      <Form action="/precognition/error-sync" method="post" validationTimeout={100}>
        {(slot) => (
          <>
            <div>
              <input name="name" placeholder="Name" onBlur={() => slot.validate('name')} />
              <Show when={slot.invalid('name')}>
                <p id="name-error">{slot.errors.name}</p>
              </Show>
            </div>

            <div>
              <input name="email" placeholder="Email" onBlur={() => slot.validate('email')} />
              <Show when={slot.invalid('email')}>
                <p id="email-error">{slot.errors.email}</p>
              </Show>
            </div>

            <Show when={slot.validating}>
              <p id="validating">Validating...</p>
            </Show>

            <button type="submit" id="submit-btn">
              Submit
            </button>
          </>
        )}
      </Form>
    </div>
  )
}
