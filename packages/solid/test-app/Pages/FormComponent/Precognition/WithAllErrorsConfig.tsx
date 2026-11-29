import { config, Form } from '@inertia-solid/solid'
import { For, Show } from 'solid-js'

export default () => {
  // Set global config for withAllErrors (no prop on the Form component)
  config.set('form.withAllErrors', true)

  return (
    <div>
      <h1>Form Precognition - All Errors via Config</h1>

      <Form action="/precognition/with-all-errors" method="post" validationTimeout={100}>
        {(slot) => (
          <>
            <div>
              <input name="name" placeholder="Name" onBlur={() => slot.validate('name')} />
              <Show when={slot.invalid('name')}>
                <div>
                  <Show
                    when={Array.isArray(slot.errors.name) && slot.errors.name}
                    fallback={<p id="name-error-0">{slot.errors.name}</p>}
                  >
                    {(errors) => (
                      <For each={errors()}>{(error, index) => <p id={`name-error-${index()}`}>{error}</p>}</For>
                    )}
                  </Show>
                </div>
              </Show>
              <Show when={slot.valid('name')}>
                <p>Name is valid!</p>
              </Show>
            </div>

            <div>
              <input name="email" placeholder="Email" onBlur={() => slot.validate('email')} />
              <Show when={slot.invalid('email')}>
                <div>
                  <Show
                    when={Array.isArray(slot.errors.email) && slot.errors.email}
                    fallback={<p id="email-error-0">{slot.errors.email}</p>}
                  >
                    {(errors) => (
                      <For each={errors()}>{(error, index) => <p id={`email-error-${index()}`}>{error}</p>}</For>
                    )}
                  </Show>
                </div>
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
