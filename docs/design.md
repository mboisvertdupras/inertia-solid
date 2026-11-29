# Design note: the Inertia v3 adapter for Solid 2.0

This note fixes the public API of the adapter and says how each part uses Solid 2.0. It contains no implementation. It is written against `inertiajs/inertia@v3.11.0` and `solid-js@2.0.4`.

Citations use these short forms. `R/`, `V/`, `S/` and `C/` are `packages/react/src`, `packages/vue3/src`, `packages/svelte/src` and `packages/core/src` at `inertiajs/inertia@v3.11.0`. `CS` is `solid-js@2.0.4 CHEATSHEET.md`. `WS` and `WC` are `@solidjs/web@2.0.4 types/server.d.ts` and `types/client.d.ts`. "The contract" is the "Adapter contract" section of `packages/solid/test-app/README.md`.

## Public API

The adapter takes React's export list, because the test app on `main` is a port of React's. The "Test app" column counts import statements in `packages/solid/test-app`.

| Export | Official adapters | Test app | Solid 2.0 shape | Built on |
| --- | --- | ---: | --- | --- |
| `router`, `http`, `progress`, `socketId`, `config` | all | 108, 3, 1, 1, 4 | Re-exported from `@inertiajs/core` (`packages/solid/src/index.ts:1`). | Nothing from Solid. |
| `createInertiaApp(options?)` | all | 6 | With `page` and `render`, it resolves to `{ head, body }`. Without them it mounts in the browser, and on the server it resolves to `(page, render) => Promise<{ head, body }>` for the Vite SSR transform (`src/createInertiaApp.ts:52-57`). Options are React's (R/createInertiaApp.ts:104-121) minus `strictMode`. `withApp(app, { ssr, page })` gets `app` as a thunk. | `render` and `hydrate` from `@solidjs/web`. |
| `App` | all | 0, received in `setup` | A component with React's props (R/App.ts:71-80) minus the render-prop `children`. | Owns the page store and every context. |
| `usePage<T>()` | all | 67 | `Page<T & SharedPageProps>`. Read `page.props.x`. Never destructure. | `useContext`, a store. |
| `useForm`, `useHttp` | all | 57, 17 | React's overloads and member names (R/useForm.ts:98-112, R/useHttp.ts:102-119). The call returns one stable object whose state members are getters. `useHttp` submits return `Promise<TResponse>`. | A store for `data` and `errors`, signals for the flags, a memo for `isDirty`. |
| `Form`, `useFormContext` | all | 58, 5 | `<Form<T>>` takes core's `FormComponentProps`. Children are JSX or `(slot) => JSX`. `ref` is a callback that receives the slot object. `useFormContext()` returns that object, or `undefined` outside a form. | `<FormContext value>` with a `null` default, because a context without a default throws outside its provider (CS:404) and `undefined` counts as no default (`solid-js@2.0.4 types/client/core.d.ts:42-45`). `useFormContext()` maps `null` to `undefined`. |
| `Link` | all | 146 | Core's `LinkComponentBaseProps` plus anchor attributes. `as` is a tag or a component. `ref` is a callback that receives the element. | `dynamic()` for `as`. `<Dynamic>` is deprecated (`@solidjs/web@2.0.4 types/index.d.ts:159`). |
| `Head` | react, vue3 | 12 | `{ title?, children? }`. It renders nothing. | Core's `createHeadManager`, provided through context. Children become strings in the adapter. |
| `Deferred` | all | 32 | `{ data, fallback, rescue?, children }`. `children` and `rescue` are JSX or `({ reloading }) => JSX`. | `<Show>` over store reads. See question 2. |
| `WhenVisible` | all | 10 | `{ data?, params?, buffer?, as?, always?, fallback, children }`. Children are JSX or `({ fetching }) => JSX`. | An `IntersectionObserver` created in `onSettled`, one signal. |
| `WhenMounted` | all | 2 | `{ children, fallback? }`, each JSX or a thunk. | A `hydrated` signal from context. |
| `InfiniteScroll` | all | 41 | Core's `InfiniteScrollComponentBaseProps`. Slots are JSX or `(slot) => JSX`. `startElement`, `endElement` and `itemsElement` take a selector or a getter. `ref` is a callback that receives `{ fetchNext, fetchPrevious, hasPrevious, hasNext }`. | Core's `useInfiniteScroll`, signals. |
| `usePoll` | all | 7 | `(interval, options or thunk, pollOptions)` returns `{ start, stop, polling }`. `polling` is a getter. | One signal. Start and stop in `onSettled`. |
| `usePrefetch` | all | 0 | `(options?)` returns `{ lastUpdatedAt, isPrefetching, isPrefetched, flush }`. The first three are getters. | Signals written from router events. |
| `useProp<T>(name)` | all | 2 | `{ value, loading, loaded }` getters. `name` is a dot path into the page props. | A store read, core's `propRefreshes`. |
| `useRemember(initial, key?, excludeKeys?)` | all | 6 | A `Signal<S>` tuple. `excludeKeys` is a getter. | `createSignal`. An effect saves through `router.remember`. |
| `setLayoutProps`, `resetLayoutProps` | all | 3, 1 | React's signatures (R/layoutProps.ts:3-19). | Core's `createLayoutPropsStore`, subscribed into a signal. |
| `/server` default export | all | 1 (+1 in the `solidFramework.ts` template) | `@inertiajs/core/server`'s default export, re-exported (`src/server.ts:1`, C/server.ts:75). | Nothing from Solid. |
| `/echo`: `echo`, type `EchoOptions` | all | 1 | `echo(options?): LiveOptions`. See question 6. | Core's `echoLive` (C/echo.ts:159-168). |
| Types `LayoutCallback`, `InertiaFormProps`, `InertiaForm`, `InertiaProp` | all | 1, 4, 0, 0 | Solid declarations under the same names. The stub lacks `InertiaForm`. | |
| Types `ResolvedComponent`, `InertiaLinkProps` | react and svelte, react and vue3 | 5, 0 | Taken. `ResolvedComponent` types the `import.meta.glob` result. | |
| Types `InertiaPrecognitiveFormProps`, `SetDataAction`, `SetDataByKeyValuePair`, `SetDataByMethod`, `SetDataByObject` | react only | 0 | Taken, because the Solid form has React's `setData`. The stub lacks all five. | |
| `createForm` | vue3, svelte | 0 | Not taken. TSX accepts `<Form<T>>`, as React's docs show ([TypeScript, Form component](https://inertiajs.com/docs/v3/advanced/typescript)). | |
| `inertia` action, `page` | svelte | 0 | Not taken. Solid 2.0 has no `use:` directives (CS:730), and `usePage()` covers `page`. | |
| Types `InertiaPrecognitiveForm`, `VueInertiaAppConfig`, `SvelteInertiaAppConfig`, `VuePageHandlerArgs` | vue3, svelte | 0 | Not taken. Each names a Vue or Svelte detail. | |

## How the page state uses stores and context

- `App` creates the page store in its body and provides it with `<PageContext value={page}>`. Module scope is shared by every SSR request in one process (CS "Context"), so no page state lives there.
- `router.init` runs in the `App` body, on the client only, as in Vue (V/app.ts:156-175). `swapComponent` writes the store and then calls `flush()`, so that the DOM is current when its promise resolves. Reads lag writes until a flush (CS:85). The router calls `swapComponent` outside any owner, so the write is legal (CS:739). This last point is an inference.
- A swap assigns each top-level page field and each top-level prop. Core reuses the old object for a deep-equal prop when the component is unchanged (C/response.ts:442-445), so a reader of that prop does not re-run. `tests/pages.spec.ts:10` requires this, and a Solid effect never compares values (CS:117). One signal that holds the whole page would fail that test.
- A page component receives one `props` object whose keys read the store (the contract). A visit without `preserveState` re-creates the page component. A visit with `preserveState` only updates the props.
- Core's `normalizeLayouts` turns `Page.layout` and the default `layout` option into a list. Each level of the list stays mounted while its component is the same function, and the page is the innermost child. A layout's props merge the page props, its static props and the `setLayoutProps` values, in React's order (R/App.ts:227-232).
- Every hook in the contract except `useRemember` returns one object with getters. A component body runs once, so a destructured value would never update.

## Where Solid 2.0 async applies

In Solid 2.0 a computation that returns a promise is async. A read before the first value throws `NotReadyError` to the nearest `<Loading>`, and `isPending` reports a change in flight (CS "Async", `solid-js@2.0.4 types/client/flow.d.ts`).

- Inertia gives the adapter no promise to read. Core resolves the page component and then calls `swapComponent` (C/page.ts:212-216, :302). Core reports deferred props, reloads and form progress through page fields and visit callbacks. The adapter therefore holds `processing`, `reloading`, `fetching` and `polling` in signals that those callbacks write. None of them is an `isPending` read.
- A page can use async memos and `<Loading>` without help from the adapter. `App` adds no `<Loading>` of its own.
- When a new page reads async data outside a `<Loading>`, Solid keeps the previous content until the data lands. This is an inference from `@solidjs/signals@2.0.4 README.md:123`. Core continues the visit as soon as the swap promise resolves (C/page.ts:302), so this case needs a test before the adapter documents it.
- `submit` must send the result of a `setData` call made in the same tick. Reads lag writes (CS:85), so `submit` flushes first or reads a plain copy.

## SSR

- `createInertiaApp` resolves the page component before it renders, as React does (R/createInertiaApp.ts:161). `renderToString` is synchronous and renders `<Loading>` fallbacks ([solidjs/solid `documentation/solid-2.0/12-ssr-http.md`](https://github.com/solidjs/solid/blob/main/documentation/solid-2.0/12-ssr-http.md)). `await renderToStream(...)` resolves to the settled HTML string (WS:326-344). See question 4.
- The body is core's `buildSSRBody(id, page, html)` (C/ssrUtils.ts:4-7). The head is the `string[]` that core's head manager passes to `onHeadUpdate`, as in React (R/App.ts:108-115). Solid's own head collection, `useHead` with the `onHead` render option, delivers one string that also carries preloads and styles (WS:227-262). The adapter does not use it.
- In the browser, the adapter calls `hydrate` when the root element has `data-server-rendered` and `render` otherwise (R/createInertiaApp.ts:238-242). The initial page comes from core's `getInitialPageFromDOM(id)`.
- `WhenMounted` and `useProp` read a `hydrated` signal that `App` provides and sets in `onSettled`, as Vue and Svelte do (V/app.ts:153-157). `isHydrating()` is not reactive (`solid-js@2.0.4 types/client/hydration.d.ts:82-93`), so it cannot switch the view.
- `@inertiajs/vite` accepts the adapter through its `frameworks` option (`packages/solid/test-app/solidFramework.ts`). The Solid plugin runs with `ssr: true`, so the client output can hydrate.

## Deliberately different from the React adapter

| React at v3.11.0 | Solid adapter | Reason |
| --- | --- | --- |
| `strictMode` option (R/createInertiaApp.ts:118, :146-148) | No option | Solid has no StrictMode. |
| `withApp(element, { ssr, page })` (R/createInertiaApp.ts:37-40) | `withApp(app, { ssr, page })`, where `app` is a thunk | Solid builds the tree where the JSX runs, so the wrapper must call `app()` inside its provider (the contract). |
| A non-`preserveState` visit sets `key: Date.now()` to remount the page (R/App.ts:151, :187) | The page component is re-created explicitly | Solid has no `key` prop and no reconciler. |
| Layouts persist because React keeps an element whose type is unchanged (R/App.ts:224-235) | Each layout level stays mounted while its component is the same function | Solid does not diff, so the adapter compares the functions. |
| `router.init` in the render body behind a module flag, with a placeholder swap and a replay (R/App.ts:53-63, :119-133) | `router.init` once in the `App` body, client only | A Solid component body runs once, and module state leaks across SSR requests. |
| `flushSync` around the swap (R/App.ts:147). `startTransition` for the dirty flag (R/Form.ts:34-37, :162) | `flush()` after the swap. No transition call | `flush()` drains writes synchronously (CS:164). Solid 2.0 removed `startTransition` (CS removed table). |
| `forwardRef` on `Form`, `Link` and `InfiniteScroll`, and `useImperativeHandle` on `Form` and `InfiniteScroll` (R/Form.ts:52, :317, R/Link.ts:29, R/InfiniteScroll.ts:81, :272) | `ref` is a callback prop | Solid passes `ref` as a prop, and refs are callbacks (CS "Refs and directives"). |
| `RefObject` for `startElement` and its siblings (R/InfiniteScroll.ts:25, :65-67). `MutableRefObject` for the exclude keys of `useRemember` (R/useRemember.ts:7) | A getter in each place | Solid has no `{ current }` objects. |
| The form object is rebuilt on every render, and a `dataRef` keeps `setData` and `post` consistent in one tick (R/useFormState.ts:149-168, :345-361) | One stable object with getters. `submit` reads the latest data | The body runs once. The three same-tick tests are React-only (`tests/README.md`), so Solid needs its own. |
| `usePage()` returns the page object of the current render (R/usePage.ts:5-12) | `usePage()` returns one live store | The value must update without a re-render. |
| `WhenMounted` uses `useSyncExternalStore` snapshots (R/WhenMounted.ts:8-16) | A `hydrated` signal from context | Solid has no per-component server snapshot. |

The Reserved Keys test (`tests/form-helper.spec.ts:1235`) stays an expected failure. It needs form fields on the form object, as in Vue (V/useForm.ts:40-48), and the Solid form keeps them under `form.data` as React does. The 11 React-only tests skip under `PACKAGE=solid` (`tests/README.md`), so the adapter needs its own tests for same-tick `setData`, `setData` re-renders and `setDefaults`, arrow and function-declaration layouts, array layouts, and child state in `<Form>`.

## Decisions

Each of these is low-stakes and can be overruled.

1. `useForm` and `useHttp` keep React's shape, with data under `form.data`. The contract fixes this. Solid 2.0 removed `createMutable` (CS removed table), so top-level assignment as in Vue or Svelte would need a hand-written accessor per field.
2. `form.data` and `form.errors` are stores, so a read of `form.data.name` re-runs only when `name` changes.
3. `useRemember` returns a signal tuple (the contract), and its third argument is a getter.
4. `App` and the six React-named types missing from the stub are exported. The stub's extra prop types, such as `FormProps` and `DeferredProps`, stay.
5. `createForm`, the `inertia` action and `page` are not taken. `createForm` is three lines if you want it later.
6. `config` is core's `config` with no `extend`, because the adapter adds no keys.
7. `Head` uses core's head manager, not Solid's `useHead`. The specs check `data-inertia` and `head-key`. Core's manager matches tags by `data-inertia`. `Head` turns `head-key` into `data-inertia` and its children into HTML strings itself, as React's does (R/Head.ts:98-117).
8. `withApp` receives `{ ssr, page }` as in React. The stub types only `{ page }` today.
9. Apart from the render function in question 3, a bare one-argument arrow function on `Page.layout` is a callback over page props. An arrow component goes in an array, as the [layouts page](https://inertiajs.com/docs/v3/the-basics/layouts) says. A function declaration works bare. A function that the default `layout` option returns is always a component, as in React (R/App.ts:213-217).
10. `solid-js` and `@solidjs/web` stay peer dependencies, because Solid requires a single `solid-js` install (CS:602).

## Questions for Marc

The contract already fixes the outward shape of `usePage` and `useForm`, so neither is asked again here.

1. **How should a visit update the page props store?**
   - A. Assign each top-level prop. Cost: a changed prop replaces its whole subtree, so a `<For>` over a reloaded list re-creates every row. Values read from the store are proxies, and code that needs plain data calls `snapshot`.
   - B. `reconcile` the new props into the old ones. Rows survive a reload. Cost: the cost of A, plus items match by `id`, which is not how core merges props. The effect on core's merge, once and optimistic props is untested.
   - C. One signal per top-level prop, holding core's plain objects. Cost: no tracking below the top level, and more adapter code than a store.
   - Recommendation: A. It matches core's replace semantics and passes `tests/pages.spec.ts:10`. Revisit B with a measured case.
2. **Is a deferred prop that has not arrived `undefined`, or not ready?**
   - A. `undefined`, as upstream. `<Deferred>` checks the keys and `rescuedProps` (R/Deferred.ts:32, :64-67). Cost: the adapter does not use `<Loading>` for the feature closest to it.
   - B. A read of a missing deferred prop throws `NotReadyError`, and `<Deferred>` is a `<Loading>`. Cost: a read outside a boundary holds the first mount (WC:162-176), and `renderToString` can only render the fallback. Pages ported from React that test `props.x === undefined` break.
   - Recommendation: A.
3. **Which form does a render-function layout take?** The evidence argues against the contract here.
   - A. React's `(page) => JSX`, as the contract and about 17 test-app pages have it. Cost: the adapter cannot see which layout the arrow renders, so it cannot keep that layout mounted from page A to page B. `tests/pages.spec.ts:27` checks this for `render-function`, and it runs under `PACKAGE=solid`. Solid has no `isValidElement`, so the adapter must also call the arrow once to tell it from a props callback. Both points are inferences.
   - B. Vue's and Svelte's `(h, page) => h(Layout, [page])` (S/components/App.svelte:102-115). Two parameters identify it without a call, and `h` returns a description that the adapter compares by component. Cost: it differs from React and from the contract, and those pages change.
   - C. No render function. Arrays and named layouts cover the same cases. Cost: no free-form wrapper markup around the page.
   - Recommendation: B.
4. **What does `render` accept on the server?**
   - A. `renderToString` only, as the stub types it. Cost: async memos in a page render their `<Loading>` fallback on the server. What an async read outside a boundary does under `renderToString` is not verified.
   - B. Any `(fn) => string | PromiseLike<string>`, awaited. The caller passes `renderToString` or `renderToStream`. Cost: a wider type than the stub, and hydration of server-resolved async values needs its own tests. Nothing streams to the browser, because core's server returns one JSON body (C/server.ts:127-131).
   - C. `renderToStream` always. Cost: it breaks `ssr.tsx` and `solidFramework.ts`, which pass `renderToString`.
   - Recommendation: B, with the Vite template left on `renderToString` until a streaming test passes.
5. **What is the npm package name?** It is `@inertia-solid/solid` and private today. The name appears in every test-app import and in `solidFramework.ts`.
   - A. `@inertia-solid/solid`. Cost: it needs the npm organisation `inertia-solid`, and "solid" appears twice.
   - B. Unscoped `inertia-solid`. Cost: a community adapter may hold the name. This note did not check, because the project forbids lookups of community adapters.
   - C. A scope you own, such as `@<your-scope>/inertia-solid`. Cost: a longer import. It is always available and reads as unofficial.
   - `@inertiajs/solid` is upstream's to give. The Vite plugin's docs use that name as their example (`inertiajs/inertia@v3.11.0 packages/vite/src/index.ts:54-72`).
   - Recommendation: C, unless you already hold the `inertia-solid` organisation.
6. **How does `/echo` find the Echo instance?** Each official adapter imports `echo` and `echoIsConfigured` from `@laravel/echo-<framework>` (R/echo.ts:1-9). `@laravel/echo-solid` does not exist on npm (checked 2026-11-29).
   - A. Require `echo({ resolve })`, where `resolve` returns the app's Echo instance. Core treats a given `resolve` as configured (C/echo.ts:159-168), and the test app already calls it this way (`app.tsx:42`). Cost: a bare `echo()` cannot work, unlike the docs' `live: echo()`.
   - B. A, plus a default of `window.Echo`. Cost: it depends on a global that the adapter cannot type or verify.
   - C. Ship a Solid binding with its own `configureEcho`. Cost: a second package's worth of API, plus `laravel-echo` as a peer.
   - Recommendation: A.
