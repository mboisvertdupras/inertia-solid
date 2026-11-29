import { Link } from '@inertia-solid/solid'
import { createEffect, merge } from 'solid-js'

export default (rawProps: {
  foo?: number
  bar: number
  baz: number
  headers: Record<string, string>
}) => {
  const props = merge({ foo: 0 }, rawProps)

  createEffect(
    () => ({ foo: props.foo, bar: props.bar, baz: props.baz, headers: props.headers }),
    (value) => {
      window._inertia_props = value
    },
  )

  return (
    <div>
      <span class="text">This is the links page that demonstrates partial reloads</span>
      <span class="foo-text">Foo is now {props.foo}</span>
      <span class="bar-text">Bar is now {props.bar}</span>
      <span class="baz-text">Baz is now {props.baz}</span>
      <pre class="headers">{JSON.stringify(props.headers, null, 2)}</pre>

      <Link href="/links/partial-reloads" data={{ foo: props.foo }} class="all">
        Update All
      </Link>
      <Link href="/links/partial-reloads" only={['headers', 'foo', 'bar']} data={{ foo: props.foo }} class="foo-bar">
        Only foo + bar
      </Link>
      <Link href="/links/partial-reloads" only={['headers', 'baz']} data={{ foo: props.foo }} class="baz">
        Only baz
      </Link>
      <Link href="/links/partial-reloads" except={['foo', 'bar']} data={{ foo: props.foo }} class="except-foo-bar">
        Except foo + bar
      </Link>
      <Link href="/links/partial-reloads" except={['baz']} data={{ foo: props.foo }} class="except-baz">
        Except baz
      </Link>
    </div>
  )
}
