import { Form } from '@inertia-solid/solid'
import { Show } from 'solid-js'
import MethodsTestComponent from './MethodsTestComponent'

export default () => (
  <Form action="/form-component/context/methods" method="post">
    {(slot) => (
      <>
        <Show when={Object.keys(slot.errors).length > 0}>
          <pre>{JSON.stringify(slot.errors, null, 2)}</pre>
        </Show>

        <input type="text" name="name" defaultValue="Initial Name" />
        <input type="email" name="email" defaultValue="initial@example.com" />
        <textarea name="bio" defaultValue="Initial bio" />

        <MethodsTestComponent />
      </>
    )}
  </Form>
)
