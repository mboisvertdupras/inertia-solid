import { WhenVisible } from '@inertia-solid/solid'
import { createSignal } from 'solid-js'

export default () => {
  const [tag, setTag] = createSignal('div')

  return (
    <div>
      <button onClick={() => setTag('section')}>Use section</button>
      <div style={{ height: '3000px' }}>Spacer</div>
      <WhenVisible as={tag()} fallback={<div>Loading content...</div>}>
        <div id="loaded">Content loaded</div>
      </WhenVisible>
    </div>
  )
}
