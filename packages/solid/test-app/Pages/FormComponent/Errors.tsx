import { Form } from '@inertia-solid/solid'
import { createSignal } from 'solid-js'

export default () => {
  const [errorBag, setErrorBag] = createSignal<string | null>(null)

  return (
    <Form
      action={errorBag() ? '/form-component/errors/bag' : '/form-component/errors'}
      method="post"
      errorBag={errorBag()}
    >
      {(slot) => (
        <>
          <h1>Form Errors</h1>

          {slot.hasErrors ? <div>Form has errors</div> : <div>No errors</div>}

          <div>
            <label for="name">Name</label>
            <input type="text" name="name" id="name" />
            <div id="error_name">{slot.errors.name}</div>
          </div>

          <div>
            <label for="handle">Handle</label>
            <input type="text" name="handle" id="handle" />
            <div id="error_handle">{slot.errors.handle}</div>
          </div>

          <div>
            <button
              type="button"
              onClick={() =>
                slot.setError({
                  name: 'The name field is required.',
                  handle: 'The handle field is invalid.',
                })
              }
            >
              Set Errors
            </button>
            <button type="button" onClick={() => slot.clearErrors()}>
              Clear Errors
            </button>
            <button type="button" onClick={() => slot.clearErrors('name')}>
              Clear Name Error
            </button>
            <button type="button" onClick={() => setErrorBag('bag')}>
              Use Error Bag
            </button>
          </div>

          <button type="submit">Submit</button>
        </>
      )}
    </Form>
  )
}
