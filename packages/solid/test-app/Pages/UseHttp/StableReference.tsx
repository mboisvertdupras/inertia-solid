import { useHttp } from '@inertia-solid/solid'
import { createSignal, onSettled, Show } from 'solid-js'

interface SearchResponse {
  items: string[]
  total: number
  query: string | null
}

export default () => {
  const http = useHttp<{ query: string }, SearchResponse>({ query: '' })
  let renderCount = 0
  const [result, setResult] = createSignal<SearchResponse | null>(null)

  renderCount++

  const { get } = http

  const fetchData = async () => {
    try {
      const data = await get('/api/data')
      setResult(data)
    } catch {
      // ignore
    }
  }

  onSettled(() => {
    fetchData()
  })

  return (
    <div>
      <h1>useHttp Stable Reference Test</h1>
      <div id="render-count">Render count: {renderCount}</div>
      <Show when={http.recentlySuccessful}>
        <div id="recently-successful">Recently successful</div>
      </Show>
      <Show when={result()}>{(data) => <div id="result">Items: {data().items.join(', ')}</div>}</Show>
    </div>
  )
}
