import { useForm } from '@inertia-solid/solid'
import { createEffect, createSignal, Show } from 'solid-js'

export default () => {
  const form = useForm({ name: '' })
  const [renderCount, setRenderCount] = createSignal(0)

  createEffect(
    () => form.post,
    (post) => {
      setRenderCount((count) => count + 1)
      post('/form-helper/stable-reference', {
        preserveState: true,
      })
    },
  )

  return (
    <div>
      <h1>useForm Stable Reference Test</h1>
      <div id="render-count">Render count: {renderCount()}</div>
      <Show when={form.recentlySuccessful}>
        <div id="recently-successful">Recently successful</div>
      </Show>
      <Show when={form.wasSuccessful}>
        <div id="was-successful">Was successful</div>
      </Show>
    </div>
  )
}
