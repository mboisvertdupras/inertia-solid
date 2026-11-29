import { useFormContext } from '@inertia-solid/solid'
import { Show } from 'solid-js'

export default (props: { formId?: string }) => {
  const form = useFormContext()

  return (
    <>
      <Show when={form} fallback={<div>No form context available</div>}>
        {(ctx) => (
          <div>
            <span>Child: Form is {ctx().isDirty ? 'dirty' : 'clean'}</span>
            <Show when={ctx().hasErrors}>
              <span> | Child: Form has errors</span>
            </Show>
            <Show when={ctx().processing}>
              <span> | Child: Form is processing</span>
            </Show>
            <Show when={ctx().wasSuccessful}>
              <span> | Child: Form was successful</span>
            </Show>
            <Show when={ctx().recentlySuccessful}>
              <span> | Child: Form recently successful</span>
            </Show>
            <Show when={ctx().errors.name}>
              <span> | Error: {ctx().errors.name}</span>
            </Show>
          </div>
        )}
      </Show>

      <button
        type="button"
        onClick={() => form?.setError('name', props.formId ? 'Error from child' : 'Error set from child component')}
      >
        Set Error
      </button>
      <button type="button" onClick={() => form?.clearErrors('name')}>
        Clear Error
      </button>
      <Show when={!props.formId}>
        <button type="button" onClick={() => form?.submit()}>
          Submit from Child
        </button>
        <button type="button" onClick={() => form?.reset()}>
          Reset from Child
        </button>
        <button type="button" onClick={() => form?.defaults()}>
          Set Defaults
        </button>
      </Show>
    </>
  )
}
