import { Form } from '@inertia-solid/solid'
import { Show } from 'solid-js'

export default () => {
  return (
    <div>
      <h1>OnSubmitComplete Defaults Test</h1>

      <Form method="post" onSubmitComplete={(props) => props.defaults()}>
        {(slot) => (
          <>
            <div>
              <p id="dirty-status">{slot.isDirty ? 'Form is dirty' : 'Form is clean'}</p>
            </div>

            <div>
              <input type="text" name="name" id="name" placeholder="Name" defaultValue="John Doe" />
              <Show when={slot.errors.name}>
                <p id="error_name">{slot.errors.name}</p>
              </Show>
            </div>

            <div>
              <input type="email" name="email" id="email" placeholder="Email" defaultValue="john@doe.biz" />
              <Show when={slot.errors.email}>
                <p id="error_email">{slot.errors.email}</p>
              </Show>
            </div>

            <div>
              <button type="submit">Submit</button>
            </div>
          </>
        )}
      </Form>
    </div>
  )
}
