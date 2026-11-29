import { Form } from '@inertia-solid/solid'
import { Show } from 'solid-js'

export default () => {
  return (
    <div>
      <h1>Form Redirect Test</h1>

      <Form method="post" onSubmitComplete={(form) => form.reset('name')}>
        {(slot) => (
          <>
            <div>
              <input type="text" name="name" id="name" placeholder="Name" defaultValue="John Doe" />
              <Show when={slot.errors.name}>
                <p id="error_name">{slot.errors.name}</p>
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
