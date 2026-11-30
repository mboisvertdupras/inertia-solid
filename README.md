# inertia-solid

Inertia.js v3 client adapter for Solid 2.0 — work in progress

The design note is in [docs/design.md](docs/design.md). It covers the public API, how each part uses Solid 2.0, and where the adapter differs from the React adapter.

## Conformance

The adapter runs Inertia's own Playwright suite, copied from `inertiajs/inertia` at `v3.11.0`. These are the counts at commit `513253e`, one run each, with 2 workers. [tests/README.md](tests/README.md) gives the reason for every skip and the cause of every failure. Apart from Reserved Keys, described below, none of the failures is an adapter bug.

| Mode | Browser | Total | Passed | Failed | Skipped | Flaky |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Client | Chromium | 1200 | 1163 | 2 | 35 | 0 |
| Client | WebKit | 1200 | 1161 | 7 | 32 | 0 |
| SSR | Chromium | 29 | 27 | 0 | 2 | 0 |
| SSR | WebKit | 29 | 27 | 0 | 2 | 0 |

At that commit the adapter did not check for reserved keys, so the Reserved Keys test (`form-helper.spec.ts:1238`) failed on both browsers. `useForm` now checks them as Vue and Svelte do, and the test passes. Solid keeps fields under `form.data`, so the `[Inertia] useForm()` reserved-key error is kept for parity with Vue and Svelte and nothing is actually overwritten; the reserved names include `data`, `errors`, `progress`, `processing`, `query`, `reset` and `submit`. The other Chromium fail, `deferred-props-cancellation.spec.ts:103`, fails every run on macOS Chromium for Solid and for upstream React (independent run on an idle Mac, Playwright 1.65.1, 10 of 10), and 1 of 48 replays on this Linux box. It is a failure shared with upstream React, not adapter-caused. Of the other WebKit fails, 4 come from Linux WebKit (upstream runs WebKit only on macOS) and 2 are timing races in the tests under CPU load. The same Mac run found 12 QUERY-method tests that fail on macOS WebKit for Solid, React and Vue alike, and `infinite-scroll.spec.ts:649` flaky on Chromium for Solid and React. [tests/README.md](tests/README.md) lists them under "macOS".

Counts at `6c3ae78`, the code head of the post-close fixes, run on 2026-11-30 with `--workers=2` on Linux:

| Mode | Browser | Total | Passed | Failed | Skipped | Flaky |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Client | Chromium | 1204 | 1169 | 0 | 35 | 0 |
| SSR | Chromium | 29 | 27 | 0 | 2 | 0 |

Client mode now has 1204 tests: the 1200 upstream tests plus the 4 in `tests/solid-adapter.spec.ts`. `form-helper.spec.ts:1238` passes. `deferred-props-cancellation.spec.ts:103` passed in this Linux run. WebKit was not run in full at this commit.

Versions, checked on npm and GitHub on 2026-11-30 and unchanged since the pin:

| Package | Version |
| --- | --- |
| `solid-js` | 2.0.4 |
| `@solidjs/web` | 2.0.4 |
| `@solidjs/vite-plugin` | 3.0.1 |
| `@inertiajs/core` | 3.11.0 |
| Inertia suite | `inertiajs/inertia` `v3.11.0` (`f3125577`) |
| `@playwright/test` | 1.65.1, with Chromium headless shell 1255 and WebKit 2388 |

## Layouts

`Page.layout` takes the forms in the [layouts docs](https://inertiajs.com/docs/v3/the-basics/layouts), with Vue's and Svelte's `(h, page) => h(Layout, [page])` as the render function ([docs/design.md](docs/design.md), D3). A bare arrow function with at most one parameter is a layout callback over the page props, as in React and Vue. A Solid arrow component looks the same, so the adapter cannot tell the two apart:

```tsx
const ArrowLayout = (props) => <div>{props.children}</div>

Page.layout = ArrowLayout                          // a callback: the layout is lost
Page.layout = [ArrowLayout]                        // a layout
Page.layout = (h, page) => h(ArrowLayout, [page])  // a layout
```

A function declaration works bare. In the browser, an arrow layout whose root is a native element returns a DOM node: the adapter logs an `[Inertia]` warning that names these fixes, and the page renders without the layout. The warning catches only that case. An arrow whose root is a flow component such as `<Show>` returns a function, which is taken as the layout component, so the layout renders without the page content and nothing is logged. On the server a bare arrow layout's result is SSR markup, which is read as layout props, so with a default layout the client and the server disagree. The rule stays the same: put an arrow layout in an array, use a function declaration, or write `(h, page) => h(ArrowLayout, [page])`.

## Live props over Laravel Echo

`@laravel/echo-solid` does not exist, so the adapter has no bound Echo instance to fall back on. A bare `echo()` is not supported: pass `resolve`, a function that returns your Echo instance.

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

## Licence

MIT, `Copyright (c) 2026 inertia-solid contributors`. See [LICENSE](LICENSE).

These paths come from or adapt parts of [inertiajs/inertia](https://github.com/inertiajs/inertia) v3.11.0 (commit `f3125577a9e5a5a8bcdecffefc2e6577282f7868`) and stay under its MIT notice. [NOTICE](NOTICE) has the details and the notice text.

- `tests/`, copied from upstream, except `tests/solid-adapter.spec.ts` and `tests/README.md`. Notice: [tests/LICENSE](tests/LICENSE).
- `packages/solid/test-app/`, ported from upstream, except `README.md`, `Layouts/ArrowLayout.tsx` and `Pages/SolidAdapter/`. Notice: [packages/solid/test-app/LICENSE](packages/solid/test-app/LICENSE).
- `packages/solid/src/`, this repo's adapter, adapts parts of upstream's React, Vue and Svelte adapters. Notice: [packages/solid/LICENSE](packages/solid/LICENSE).
- `playwright.config.ts` and `playwright.js`, copied from upstream. Notice: [NOTICE](NOTICE).
