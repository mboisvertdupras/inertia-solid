# Inertia.js Solid Adapter

## Introduction

`@inertia-solid/solid` is an [Inertia.js](https://inertiajs.com) v3 client adapter for [Solid](https://www.solidjs.com) 2.0. It lets you build single-page Solid applications with classic server-side routing and controllers, without building an API.

The adapter supports the Inertia v3 protocol, including:

- Page visits, forms, file uploads with progress, and server-side validation
- Optimistic updates
- Partial reloads, deferred props, prefetching, polling, and infinite scroll
- Live props over Laravel Echo
- Server-side rendering and history encryption

## Official documentation

The [Inertia.js v3 documentation](https://inertiajs.com/docs/v3) covers general usage and the protocol. [docs/design.md](docs/design.md) explains how this adapter maps Inertia onto Solid 2.0.

## Installation

Your application needs `solid-js` `^2.0.4` and `@solidjs/web` `^2.0.4`, which are peer dependencies of the adapter, and `@solidjs/vite-plugin` `^3.0.1` to compile Solid with Vite. The adapter installs `@inertiajs/core` `3.11.0` as its own dependency.

```sh
npm install @inertia-solid/solid solid-js @solidjs/web
npm install --save-dev @solidjs/vite-plugin
```

With pnpm:

```sh
pnpm add @inertia-solid/solid solid-js @solidjs/web
pnpm add --save-dev @solidjs/vite-plugin
```

The server side is a standard Inertia v3 setup.

### Vite configuration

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

### Client entry

Create the application in `resources/js/app.tsx`:

```tsx
import { createInertiaApp, type ResolvedComponent } from '@inertia-solid/solid'
import Layout from './Layouts/Layout'

const pages = import.meta.glob<ResolvedComponent>('./Pages/**/*.tsx', { eager: true })

createInertiaApp({
  resolve: (name) => pages[`./Pages/${name}.tsx`],
  layout: () => Layout,
})
```

The `layout` option sets a default layout for every page. It is optional.

### Server-side rendering

Create the server entry in `resources/js/ssr.tsx`:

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

Build both bundles with `vite build && vite build --ssr`. In the browser, the adapter hydrates the server-rendered markup when it is present and renders from scratch when it is not.

## Usage

### Pages

A page is a Solid component. `usePage()` returns the current page as a live store:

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

A Solid component body runs once. Read reactive properties such as `page.props.auth.user.name` where you use them, and do not destructure them. The same rule applies to the objects that `useForm`, `useHttp`, `usePoll`, `usePrefetch`, and `useProp` return.

### Forms

`useForm` keeps the form fields under `form.data`:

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

`form.data` and `form.errors` are Solid stores, so a read of `form.data.name` updates only when `name` changes. The adapter also exports the `<Form>` component and `useFormContext`.

### Layouts

`Page.layout` accepts the forms described in the [Inertia layouts documentation](https://inertiajs.com/docs/v3/the-basics/layouts), with two Solid-specific rules. First, a render-function layout takes `h` and the page, as in the Vue and Svelte adapters, so you write `(h, page) => h(Layout, [page])`.

Second, the adapter treats a bare arrow function with at most one parameter as a layout callback over the page props. To use an arrow-function component as a layout, wrap it in an array, pass it to a render function, or declare it with `function`:

```tsx
const ArrowLayout = (props) => <div>{props.children}</div>

Page.layout = [ArrowLayout]
Page.layout = (h, page) => h(ArrowLayout, [page])
```

### Live props with Laravel Echo

`@laravel/echo-solid` does not exist yet, so the adapter has no bound Echo instance to use. Pass `resolve` to `echo()` from `@inertia-solid/solid/echo`, and return your Echo instance from it:

```ts
import { createInertiaApp } from '@inertia-solid/solid'
import { echo } from '@inertia-solid/solid/echo'
import Echo from 'laravel-echo'

let instance: Echo<'reverb'> | undefined

createInertiaApp({
  live: echo({ resolve: () => (instance ??= new Echo({ broadcaster: 'reverb' })) }),
  // ...
})
```

## Exports

| Entry point | Runtime exports |
| --- | --- |
| `@inertia-solid/solid` | `createInertiaApp`, `App`, `Link`, `Head`, `Form`, `Deferred`, `WhenVisible`, `WhenMounted`, `InfiniteScroll`, `usePage`, `useForm`, `useFormContext`, `useHttp`, `usePoll`, `usePrefetch`, `useProp`, `useRemember`, `setLayoutProps`, `resetLayoutProps`, `router`, `http`, `progress`, `config`, `socketId` |
| `@inertia-solid/solid/server` | The default export of `@inertiajs/core/server`, imported as `createServer` in `ssr.tsx` |
| `@inertia-solid/solid/echo` | `echo` |

[packages/solid/src/index.ts](packages/solid/src/index.ts) lists the exported types.

## Differences from the React adapter

The React examples in the Inertia documentation apply to this adapter, with these differences:

- `createInertiaApp` has no `strictMode` option.
- `usePage()` returns one live store, not the page of the current render.
- Hooks return one stable object with getters. `useRemember` returns a Solid signal, `[value, setValue]`, and its third argument is a getter.
- `ref` on `Form`, `Link`, and `InfiniteScroll` is a callback prop.
- `InfiniteScroll` accepts a CSS selector or an element getter for `startElement`, `endElement`, and `itemsElement`.
- `withApp(app, { ssr, page })` receives `app` as a function. Call `app()` inside your providers.
- Render-function layouts and arrow-function layouts follow the rules in [Layouts](#layouts).
- `echo()` requires `resolve`, as described in [Live props with Laravel Echo](#live-props-with-laravel-echo).

## Example application

[examples/laravel](examples/laravel) is a Laravel 13 application with four pages, a shared layout, a form, and server-side rendering. Its [README](examples/laravel/README.md) has the commands to install, build, and serve it.

## Testing and development

Working in this repository requires pnpm `>= 11.1.1`:

```sh
pnpm install
pnpm typecheck
pnpm lint
pnpm test
pnpm test:ssr
```

The adapter runs against Inertia's v3.11.0 Playwright conformance suite. [tests/README.md](tests/README.md) covers the suite, the WebKit runs, and how to re-sync to a newer Inertia release.

## Releasing

Releases are published to npm from GitHub Actions. Bump `version` in `packages/solid/package.json` in a pull request and merge it. Then create a GitHub Release whose tag is `vX.Y.Z`, matching that version:

```sh
gh release create v0.1.0 --generate-notes
```

The `Release` workflow checks the tag against the package version, packs with pnpm, and publishes with provenance. Pull requests run the same steps with `npm publish --dry-run`.

## License

Inertia.js Solid Adapter is open-sourced software licensed under the [MIT license](LICENSE). See [NOTICE](NOTICE) for third-party notices and upstream Inertia.js attributions.
