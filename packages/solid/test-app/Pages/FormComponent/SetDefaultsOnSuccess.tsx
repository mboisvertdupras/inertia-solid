import { Form } from '@inertia-solid/solid'
import { Show } from 'solid-js'

export default () => {
  return (
    <div>
      <h1>Set Defaults On Success Test</h1>

      <Form method="post" action="/form-component/set-defaults-on-success" setDefaultsOnSuccess>
        {(slot) => (
          <>
            <p id="dirty-status">{slot.isDirty ? 'Form is dirty' : 'Form is clean'}</p>

            <div>
              <label for="name">Name</label>
              <input type="text" name="name" id="name" defaultValue="John Doe" />
              <Show when={slot.errors.name}>
                <p id="error_name">{slot.errors.name}</p>
              </Show>
            </div>

            <div>
              <label for="email">Email</label>
              <input type="email" name="email" id="email" defaultValue="john@doe.biz" />
              <Show when={slot.errors.email}>
                <p id="error_email">{slot.errors.email}</p>
              </Show>
            </div>

            <button type="submit">Submit</button>
          </>
        )}
      </Form>
    </div>
  )
}
