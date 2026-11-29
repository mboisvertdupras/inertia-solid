import { useFormContext } from '@inertia-solid/solid'
import { Show } from 'solid-js'

export default () => {
  const form = useFormContext()

  return (
    <Show when={form} fallback={<div>No context</div>}>
      {(ctx) => (
        <div>
          <span>Deeply Nested: Form is {ctx().isDirty ? 'dirty' : 'clean'}</span>
        </div>
      )}
    </Show>
  )
}
