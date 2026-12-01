import { useHttp } from '@inertia-solid/solid'
import { createSignal, Show } from 'solid-js'

export default () => {
  const http = useHttp<Record<string, never>, unknown>({})
  const [callbacks, setCallbacks] = createSignal<string[]>([])
  const [rejection, setRejection] = createSignal('')

  const record = (callback: string) => {
    setCallbacks((all) => [...all, callback])
  }

  const request = (url: string) => {
    setCallbacks([])
    setRejection('')

    http
      .get(url, {
        onHttpException: (response) => record(`onHttpException ${response.status}`),
        onNetworkError: () => record('onNetworkError'),
        onError: () => record('onError'),
      })
      .then(() => setRejection('resolved'))
      .catch((error: Error) => setRejection(error.name))
  }

  return (
    <div>
      <button id="unprocessable" onClick={() => request('/api/unprocessable-html')}>
        Request a 422 with an HTML body
      </button>
      <button id="redirect" onClick={() => request('/api/redirect-without-location')}>
        Request a 302 without a Location
      </button>
      <Show when={http.processing}>
        <span id="processing">Processing</span>
      </Show>
      <div id="callbacks">{callbacks().join(', ')}</div>
      <div id="rejection">{rejection()}</div>
    </div>
  )
}
