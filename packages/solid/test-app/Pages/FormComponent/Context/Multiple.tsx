import { Form } from '@inertia-solid/solid'
import { Show } from 'solid-js'
import ChildComponent from './ChildComponent'

export default () => (
  <>
    <Form action="/dump/post" method="post">
      {(slot) => (
        <>
          <div>
            <span>Form 1 Parent: {slot.isDirty ? 'dirty' : 'clean'}</span>
            <Show when={slot.errors.name}>
              <span> | Error: {slot.errors.name}</span>
            </Show>
          </div>
          <input type="text" name="name" defaultValue="Form 1 Name" />
          <ChildComponent formId="form1" />
        </>
      )}
    </Form>

    <Form action="/dump/post" method="post">
      {(slot) => (
        <>
          <div>
            <span>Form 2 Parent: {slot.isDirty ? 'dirty' : 'clean'}</span>
            <Show when={slot.errors.name}>
              <span> | Error: {slot.errors.name}</span>
            </Show>
          </div>
          <input type="text" name="name" defaultValue="Form 2 Name" />
          <ChildComponent formId="form2" />
        </>
      )}
    </Form>
  </>
)
