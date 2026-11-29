import { Form } from '@inertia-solid/solid'
import { Show } from 'solid-js'
import ChildComponent from './ChildComponent'
import NestedComponent from './NestedComponent'
import OutsideFormComponent from './OutsideFormComponent'

export default () => (
  <>
    <Form action="/dump/post" method="post">
      {(slot) => (
        <>
          <div>
            <span>Parent: Form is {slot.isDirty ? 'dirty' : 'clean'}</span>
            <Show when={slot.hasErrors}>
              <span> | Parent: Form has errors</span>
            </Show>
            <Show when={slot.errors.name}>
              <span> | {slot.errors.name}</span>
            </Show>
          </div>

          <input type="text" name="name" defaultValue="John Doe" />
          <input type="email" name="email" defaultValue="john@example.com" />

          <ChildComponent />
          <NestedComponent />
        </>
      )}
    </Form>

    <OutsideFormComponent />
  </>
)
