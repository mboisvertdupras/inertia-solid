import { Form, Link } from '@inertia-solid/solid'
import { createSignal } from 'solid-js'

export default () => {
  const [calls, setCalls] = createSignal<string[]>([])
  const record = (name: string) => () => setCalls((all) => [...all, name])

  return (
    <div>
      <Link href="/solid-adapter/before-update-callbacks" preserveState onBeforeUpdate={record('link')}>
        Visit
      </Link>
      <Form
        action="/solid-adapter/before-update-callbacks"
        method="post"
        options={{ preserveState: true }}
        onBeforeUpdate={record('form')}
      >
        <button type="submit">Submit</button>
      </Form>
      <div id="calls">{calls().join(', ')}</div>
    </div>
  )
}
