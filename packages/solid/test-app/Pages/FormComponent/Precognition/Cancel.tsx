import { Form } from '@inertia-solid/solid'
import { Show } from 'solid-js'

export default () => {
  return (
    <div>
      <h1>Precognition - Cancel Tests</h1>

      <h2>Auto Cancel Test</h2>
      <Form action="/precognition/default?slow=1" method="post" validationTimeout={100}>
        {(slot) => (
          <>
            <div>
              <input id="auto-cancel-name-input" name="name" placeholder="Name" onBlur={() => slot.validate('name')} />
              <Show when={slot.invalid('name')}>
                <p class="error">{slot.errors.name}</p>
              </Show>
            </div>

            <Show when={slot.validating}>
              <p class="validating">Validating...</p>
            </Show>

            <button type="submit">Submit</button>
          </>
        )}
      </Form>
    </div>
  )
}
