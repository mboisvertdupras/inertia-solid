# inertia-solid

An [Inertia.js](https://inertiajs.com) v3 client adapter for [Solid](https://www.solidjs.com) 2.0. It gives a Solid app what the official React, Vue and Svelte adapters give theirs: `createInertiaApp`, `Link`, `Head`, `useForm`, `Form`, `usePage`, deferred props, prefetching, polling, infinite scroll, live props and server-side rendering.

The package is `@inertia-solid/solid`. It is not on npm yet, and its API can still change.

The adapter is tested with Inertia's own Playwright suite, copied unchanged from `inertiajs/inertia` at `v3.11.0`. [tests/README.md](tests/README.md) has the latest results, the skipped tests and the known failures.

## Requirements

| Package | Version |
| --- | --- |
| `solid-js` | 2.0.4 or later |
| `@solidjs/web` | 2.0.4 or later |
| `@inertiajs/core` | 3.11.0 (installed by the adapter) |
| `@solidjs/vite-plugin` | 3.0.1 |
| pnpm, to work in this repo | 11.1.1 or later |

`solid-js` and `@solidjs/web` are peer dependencies, because an app must have one copy of Solid.

## Run the example

[examples/laravel](examples/laravel) is a small Laravel 13 app with four pages, a shared layout, a form and server-side rendering. Its [README](examples/laravel/README.md) has the commands to install, build and serve it.

## Set up an app

Until the package is published, use it as a pnpm workspace package, as the example does with `"@inertia-solid/solid": "workspace:*"`. The server side is a standard Inertia v3 setup.

Add the Solid plugin to `vite.config.ts`:

```ts
import solid from '@solidjs/vite-plugin'
import laravel from 'laravel-vite-plugin'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    laravel({ input: 'resources/js/app.tsx', ssr: 'resources/js/ssr.tsx', refresh: true }),
    solid({ ssr: true }),
  ],
})
```

Create the app in `resources/js/app.tsx`:

```tsx
import { createInertiaApp, type ResolvedComponent } from '@inertia-solid/solid'
import Layout from './Layouts/Layout'

const pages = import.meta.glob<ResolvedComponent>('./Pages/**/*.tsx', { eager: true })

createInertiaApp({
  resolve: (name) => pages[`./Pages/${name}.tsx`],
  layout: () => Layout,
})
```

`layout` sets a default layout and is optional.

### Server-side rendering

Add `resources/js/ssr.tsx`:

```tsx
import { createInertiaApp, type ResolvedComponent } from '@inertia-solid/solid'
import createServer from '@inertia-solid/solid/server'
import { renderToStream } from '@solidjs/web'
import Layout from './Layouts/Layout'

const pages = import.meta.glob<ResolvedComponent>('./Pages/**/*.tsx', { eager: true })

createServer((page) =>
  createInertiaApp({
    page,
    render: renderToStream,
    resolve: (name) => pages[`./Pages/${name}.tsx`],
    layout: () => Layout,
    setup: ({ App, props }) => <App {...props} />,
  }),
)
```

Build both bundles with `vite build && vite build --ssr`. In the browser, the adapter hydrates the server markup when it is there and renders from scratch when it is not.

## Pages

A page is a Solid component. `usePage()` returns the current page as a live store.

```tsx
import { Head, Link, usePage } from '@inertia-solid/solid'

export default function Me() {
  const page = usePage()

  return (
    <>
      <Head title="Me" />
      <h1>{page.props.auth.user.name}</h1>
      <Link href="/">Home</Link>
    </>
  )
}
```

A Solid component body runs once, so read `page.props.auth.user.name` where you use it and never destructure it. The same rule applies to `useForm`, `useHttp`, `usePoll`, `usePrefetch` and `useProp`. Each returns one object whose state members are getters.

## Forms

`useForm` keeps the fields under `form.data`, as the React adapter does.

```tsx
import { useForm } from '@inertia-solid/solid'
import { Show } from 'solid-js'

export default function Contact() {
  const form = useForm({ name: '', message: '' })

  function submit(event: SubmitEvent) {
    event.preventDefault()
    form.post('/contact', { onSuccess: () => form.reset() })
  }

  return (
    <form onSubmit={submit}>
      <input value={form.data.name} onInput={(e) => form.setData('name', e.currentTarget.value)} />
      <Show when={form.errors.name}>
        <span role="alert">{form.errors.name}</span>
      </Show>
      <textarea value={form.data.message} onInput={(e) => form.setData('message', e.currentTarget.value)} />
      <button type="submit" disabled={form.processing}>
        Send
      </button>
    </form>
  )
}
```

`form.data` and `form.errors` are stores, so a read of `form.data.name` updates only when `name` changes. The `<Form>` component and `useFormContext` are also available.

## Layouts

`Page.layout` takes the forms in Inertia's [layouts docs](https://inertiajs.com/docs/v3/the-basics/layouts). Two things differ from React.

A render-function layout has Vue's and Svelte's shape, `(h, page) => h(Layout, [page])`.

A layout written as an arrow function cannot be assigned bare. A bare arrow function with one parameter is a callback over the page props, as in React and Vue, and the adapter cannot tell a Solid arrow component from one.

```tsx
const ArrowLayout = (props) => <div>{props.children}</div>

Page.layout = ArrowLayout                          // read as a callback, so the layout is lost
Page.layout = [ArrowLayout]                        // a layout
Page.layout = (h, page) => h(ArrowLayout, [page])  // a layout
```

A layout written as a function declaration works bare. The adapter logs an `[Inertia]` warning for a bare arrow layout only when the layout's root is a native element, so do not rely on the warning.

## API

The adapter has the React adapter's export list, so the React examples in the [Inertia docs](https://inertiajs.com/docs/v3) apply, with the differences in the next section.

| Import from | Exports |
| --- | --- |
| `@inertia-solid/solid` | `createInertiaApp`, `App`, `router`, `http`, `progress`, `config`, `socketId` |
| | Components: `Link`, `Head`, `Form`, `Deferred`, `WhenVisible`, `WhenMounted`, `InfiniteScroll` |
| | Hooks: `usePage`, `useForm`, `useFormContext`, `useHttp`, `usePoll`, `usePrefetch`, `useProp`, `useRemember` |
| | Layout props: `setLayoutProps`, `resetLayoutProps` |
| `@inertia-solid/solid/server` | The default export of `@inertiajs/core/server`, which starts the SSR server |
| `@inertia-solid/solid/echo` | `echo` |

[packages/solid/src/index.ts](packages/solid/src/index.ts) also lists the exported types.

## Differences from the React adapter

- `createInertiaApp` has no `strictMode` option.
- `usePage()` returns one live store, not the page of the current render.
- Hooks return one stable object with getters. `useRemember` returns a signal, `[value, setValue]`, and its third argument is a getter.
- `ref` on `Form`, `Link` and `InfiniteScroll` is a callback prop.
- `InfiniteScroll` takes a selector or a getter for `startElement`, `endElement` and `itemsElement`.
- `withApp(app, { ssr, page })` receives `app` as a function. Call `app()` inside your provider.
- Render-function layouts and arrow-function layouts differ, as described under [Layouts](#layouts).
- `echo()` needs a `resolve` function, as described below.

[docs/design.md](docs/design.md) explains each difference and how every part of the adapter uses Solid 2.0.

## Live props over Laravel Echo

`@laravel/echo-solid` does not exist, so the adapter has no Echo instance to fall back on. Pass `resolve`, a function that returns your Echo instance.

```ts
import { createInertiaApp } from '@inertia-solid/solid'
import { echo } from '@inertia-solid/solid/echo'
import Echo from 'laravel-echo'

// Echo connects when it is constructed, so build it on the first subscription.
let instance: Echo<'reverb'> | undefined

createInertiaApp({
  live: echo({ resolve: () => (instance ??= new Echo<'reverb'>({ broadcaster: 'reverb' /* , ... */ })) }),
  // ...
})
```

## Development

```sh
pnpm install
pnpm typecheck
pnpm lint
pnpm test       # Inertia's suite in client mode, on Chromium
pnpm test:ssr   # the SSR tests, on Chromium
```

| Path | Contents |
| --- | --- |
| `packages/solid/src` | The adapter |
| `packages/solid/test-app` | The app the suite runs against, ported from upstream's React test app |
| `tests` | Inertia's Playwright suite and its test server |
| `examples/laravel` | The example app |
| `docs/design.md` | The design note |

[tests/README.md](tests/README.md) covers the WebKit runs, the pinned upstream commit and how to move to a newer Inertia release.

## Licence

MIT, `Copyright (c) 2026 inertia-solid contributors`. See [LICENSE](LICENSE).

These paths come from or adapt parts of [inertiajs/inertia](https://github.com/inertiajs/inertia) v3.11.0 (commit `f3125577a9e5a5a8bcdecffefc2e6577282f7868`) and stay under its MIT notice. [NOTICE](NOTICE) has the details and the notice text.

- `tests/`, copied from upstream, except `tests/solid-adapter.spec.ts` and `tests/README.md`. Notice: [tests/LICENSE](tests/LICENSE).
- `packages/solid/test-app/`, ported from upstream, except `README.md`, `Layouts/ArrowLayout.tsx` and `Pages/SolidAdapter/`. Notice: [packages/solid/test-app/LICENSE](packages/solid/test-app/LICENSE).
- `packages/solid/src/`, this repo's adapter, adapts parts of upstream's React, Vue and Svelte adapters. Notice: [packages/solid/LICENSE](packages/solid/LICENSE).
- `playwright.config.ts` and `playwright.js`, copied from upstream. Notice: [NOTICE](NOTICE).
