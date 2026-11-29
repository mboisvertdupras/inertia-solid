import { router } from '@inertia-solid/solid'
import { merge } from 'solid-js'

export default (rawProps: { foo?: string; bar?: string }) => {
  const props = merge({ foo: '', bar: '' }, rawProps)

  const replaceSequentially = () => {
    router.replaceProp('foo', 'baz')
    router.replaceProp('bar', 'qux')
  }

  return (
    <div>
      <p>Foo: {props.foo}</p>
      <p>Bar: {props.bar}</p>

      <button onClick={replaceSequentially}>Replace foo and bar sequentially</button>
    </div>
  )
}
