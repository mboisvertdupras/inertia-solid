import { useHttp } from '@inertia-solid/solid'
import { createSignal, Show } from 'solid-js'

export default () => {
  const http = useHttp<Record<string, never>, { result: string }>({})
  const [log, setLog] = createSignal<string[]>([])

  const start = (name: string, delay: number) =>
    http.get(`/api/delayed?name=${name}&delay=${delay}`).then(() => setLog((all) => [...all, `${name}: done`]))

  return (
    <div>
      <button
        onClick={() => {
          start('a', 300)
          start('b', 1500)
        }}
      >
        Start A, then B
      </button>
      <Show when={http.processing}>
        <span id="processing">Processing</span>
      </Show>
      <div id="log">{log().join(', ')}</div>
    </div>
  )
}
