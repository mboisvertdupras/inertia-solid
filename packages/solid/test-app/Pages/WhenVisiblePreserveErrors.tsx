import { useForm, usePage, WhenVisible } from '@inertia-solid/solid'
import { Show } from 'solid-js'

export default (props: { foo?: string }) => {
  const page = usePage()
  const errors = () => (page.props as { errors?: { name?: string } }).errors
  const form = useForm({ name: '' })

  const submit = () => {
    form.post('/when-visible/preserve-errors')
  }

  return (
    <>
      <Show when={errors()?.name}>
        <p id="page-error">{errors()?.name}</p>
      </Show>
      <Show when={form.errors.name}>
        <p id="form-error">{form.errors.name}</p>
      </Show>

      <button type="button" onClick={submit}>
        Submit
      </button>

      <div style={{ height: '2000px' }}></div>

      <WhenVisible data="foo" fallback={<div id="loading">Loading foo...</div>}>
        <div id="foo">Foo: {props.foo}</div>
      </WhenVisible>
    </>
  )
}
