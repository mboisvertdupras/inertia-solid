import { Form } from '@inertia-solid/solid'
import { Show } from 'solid-js'

export default () => {
  return (
    <div>
      <h1>Form Precognition Transform</h1>

      <Form
        action="/precognition/default"
        method="post"
        validationTimeout={100}
        transform={(data) => ({ name: String(data.name || '').repeat(2) })}
      >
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

            <Show when={slot.validating}>
              <p>Validating...</p>
            </Show>
          </>
        )}
      </Form>
    </div>
  )
}
