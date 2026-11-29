import { Form } from '@inertia-solid/solid'
import { createSignal, Show } from 'solid-js'

export default () => {
  const [validateFilesEnabled, setValidateFilesEnabled] = createSignal(false)

  return (
    <div>
      <h1>Form Precognition Files</h1>

      <Form action="/precognition/files" method="post" validationTimeout={100} validateFiles={validateFilesEnabled()}>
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
              <input type="file" name="avatar" id="avatar" />
              <Show when={slot.invalid('avatar')}>
                <p>{slot.errors.avatar}</p>
              </Show>
              <Show when={slot.valid('avatar')}>
                <p>Avatar is valid!</p>
              </Show>
            </div>

            <Show when={slot.validating}>
              <p>Validating...</p>
            </Show>

            <button type="button" onClick={() => setValidateFilesEnabled(!validateFilesEnabled())}>
              Toggle Validate Files ({validateFilesEnabled() ? 'enabled' : 'disabled'})
            </button>

            <button type="button" onClick={() => slot.validate({ only: ['name', 'avatar'] })}>
              Validate Both
            </button>
          </>
        )}
      </Form>
    </div>
  )
}
