# Design note: the Inertia v3 adapter for Solid 2.0

This note fixes the public API of the adapter and says how each part uses Solid 2.0. It contains no implementation. It is written against `inertiajs/inertia@v3.11.0` and `solid-js@2.0.4`.

Citations use these short forms. `R/`, `V/`, `S/` and `C/` are `packages/react/src`, `packages/vue3/src`, `packages/svelte/src` and `packages/core/src` at `inertiajs/inertia@v3.11.0`. `CS` is `solid-js@2.0.4 CHEATSHEET.md`. `WS` and `WC` are `@solidjs/web@2.0.4 types/server.d.ts` and `types/client.d.ts`. "The contract" is the "Adapter contract" section of `packages/solid/test-app/README.md`.

## Public API

The adapter takes React's export list, because the test app on `main` is a port of React's. The "Test app" column counts import statements in `packages/solid/test-app`.

| Export | Official adapters | Test app | Solid 2.0 shape | Built on |
| --- | --- | ---: | --- | --- |
| `router`, `http`, `progress`, `socketId`, `config` | all | 108, 3, 1, 1, 4 | Re-exported from `@inertiajs/core` (`packages/solid/src/index.ts:1`). | Nothing from Solid. |
| `createInertiaApp(options?)` | all | 6 | With `page` and `render`, it resolves to `{ head, body }`. Without them it mounts in the browser, and on the server it resolves to `(page, render) => Promise<{ head, body }>` for the Vite SSR transform (`src/createInertiaApp.ts:56-61`). Slice 3a builds only the browser mount. Both server branches throw `not implemented: server rendering (slice 3i)` (`src/createInertiaApp.ts:99-102`). Options are React's (R/createInertiaApp.ts:104-121) minus `strictMode`. `withApp(app, { ssr, page })` gets `app` as a thunk. | `render` and `hydrate` from `@solidjs/web`. |
| `App` | all | 0, received in `setup` | A component with React's props (R/App.ts:71-80) minus the render-prop `children`. | Owns the page store and every context. |
| `usePage<T>()` | all | 67 | `Page<T & SharedPageProps>`. Read `page.props.x`. Never destructure. | `useContext`, a store. |
| `useForm`, `useHttp` | all | 57, 17 | React's overloads and member names (R/useForm.ts:98-112, R/useHttp.ts:102-119). The call returns one stable object whose state members are getters. `useHttp` submits return `Promise<TResponse>`. | A store each for `data`, `errors` and `defaults`, signals for the flags, a memo for `isDirty`. `useForm` is built in slice 3e on `src/useFormState.ts`, which `useHttp` reuses in slice 3j. |
| `Form`, `useFormContext` | all | 58, 5 | `<Form<T>>` takes core's `FormComponentProps`. Children are JSX or `(slot) => JSX`. `ref` is a callback that receives the slot object. `useFormContext()` returns that object, or `undefined` outside a form. | `<FormContext value>` with a `null` default, because a context without a default throws outside its provider (CS:404) and `undefined` counts as no default (`solid-js@2.0.4 types/client/core.d.ts:42-45`). `useFormContext()` maps `null` to `undefined`. |
| `Link` | all | 146 | Core's `LinkComponentBaseProps` plus anchor attributes. `as` is a tag or a component. `ref` is a callback that receives the element. `onClick` is a plain handler, not the tuple form. Built in slice 3b, see "Router and Link". | `dynamic()` for `as`. `<Dynamic>` is deprecated (`@solidjs/web@2.0.4 types/index.d.ts:159`). |
| `Head` | react, vue3 | 12 | `{ title?, children? }`. It renders nothing in place. | Children render into a detached element. A `MutationObserver` and `title` feed one effect that serializes the element children for core's provider. On the server it renders nothing yet, because the detached element needs `document`. Slice 3i adds a server serializer. |
| `Deferred` | all | 32 | `{ data, fallback, rescue?, children }`. `children` and `rescue` are JSX or `({ reloading }) => JSX`. | A memo of the state, `children`, `rescue` or `fallback`, over store reads, rendered by `<Switch>`. A signal of the active reload visits feeds `reloading`. See D2 and "Partial reloads, deferred, merged and once props". |
| `WhenVisible` | all | 10 | `{ data?, params?, buffer?, as?, always?, fallback, children }`. Children are JSX or `({ fetching }) => JSX`. | An `IntersectionObserver` created in `onSettled`, one signal. |
| `WhenMounted` | all | 2 | `{ children, fallback? }`, each JSX or a thunk. | A `hydrated` signal from context. |
| `InfiniteScroll` | all | 41 | Core's `InfiniteScrollComponentBaseProps`. Slots are JSX or `(slot) => JSX`. `startElement`, `endElement` and `itemsElement` take a selector or a getter. `ref` is a callback that receives `{ fetchNext, fetchPrevious, hasPrevious, hasNext }`. | Core's `useInfiniteScroll`, signals. |
| `usePoll` | all | 7 | `(interval, options or thunk, pollOptions)` returns `{ start, stop, polling }`. `polling` is a getter. | One signal. Start and stop in `onSettled`. |
| `usePrefetch` | all | 0 | `(options?)` returns `{ lastUpdatedAt, isPrefetching, isPrefetched, flush }`. The first three are getters. | Signals written from router events. |
| `useProp<T>(name)` | all | 2 | `{ value, loading, loaded }` getters. `name` is a dot path into the page props. | A store read, core's `propRefreshes`. |
| `useRemember(initial, key?, excludeKeys?)` | all | 6 | A `Signal<S>` tuple. `excludeKeys` is a getter. | `createSignal`. An effect saves through `router.remember`. |
| `setLayoutProps`, `resetLayoutProps` | all | 3, 1 | React's signatures (R/layoutProps.ts:3-19). | Core's `createLayoutPropsStore`, subscribed into a signal. |
| `/server` default export | all | 1 (+1 in the `solidFramework.ts` template) | `@inertiajs/core/server`'s default export, re-exported (`src/server.ts:1`, C/server.ts:75). | Nothing from Solid. |
| `/echo`: `echo`, type `EchoOptions` | all | 1 | `echo({ resolve, ...options }): LiveOptions`. See D6. | Core's `echoLive` (C/echo.ts:159-168). |
| Types `LayoutCallback`, `InertiaFormProps`, `InertiaForm`, `InertiaProp` | all | 1, 4, 0, 0 | Solid declarations under the same names. Slice 3e adds `InertiaForm`. | |
| Types `ResolvedComponent`, `InertiaLinkProps` | react and svelte, react and vue3 | 5, 0 | Taken. `ResolvedComponent` types the `import.meta.glob` result. | |
| Types `InertiaPrecognitiveFormProps`, `SetDataAction`, `SetDataByKeyValuePair`, `SetDataByMethod`, `SetDataByObject` | react only | 0 | Taken, because the Solid form has React's `setData`. Exported in slice 3e. | |
| `createForm` | vue3, svelte | 0 | Not taken. TSX accepts `<Form<T>>`, as React's docs show ([TypeScript, Form component](https://inertiajs.com/docs/v3/advanced/typescript)). | |
| `inertia` action, `page` | svelte | 0 | Not taken. Solid 2.0 has no `use:` directives (CS:730), and `usePage()` covers `page`. | |
| Types `InertiaPrecognitiveForm`, `VueInertiaAppConfig`, `SvelteInertiaAppConfig`, `VuePageHandlerArgs` | vue3, svelte | 0 | Not taken. Each names a Vue or Svelte detail. | |

## How the page state uses stores and context

- `App` creates the page store in its body and provides it with `<PageContext value={page}>`. Module scope is shared by every SSR request in one process (CS "Context"), so no page state lives there.
- `router.init` runs in the `App` body, on the client only, as in Vue (V/app.ts:156-175). `swapComponent` writes the store and then calls `flush()`, so that the DOM is current when its promise resolves. Reads lag writes until a flush (CS:85). The router calls `swapComponent` outside any owner, so the write is legal (CS:739). This last point is an inference.
- A swap assigns each top-level page field and each top-level prop. Core reuses the old object for a deep-equal prop when the component is unchanged (C/response.ts:442-454), so a reader of that prop does not re-run. `tests/pages.spec.ts:10` requires this, and a Solid effect never compares values (CS:117). One signal that holds the whole page would fail that test.
- A page component receives one `props` object whose keys read the store (the contract). A visit without `preserveState` re-creates the page component. A visit with `preserveState` only updates the props.
- Core's `normalizeLayouts` turns `Page.layout` and the default `layout` option into a list. Each level of the list stays mounted while its component is the same function, and the page is the innermost child. A layout's props merge the page props, its static props and the `setLayoutProps` values, in React's order (R/App.ts:227-232).
- A render-function layout is `(h, page) => h(Layout, [page])`, as in Vue and Svelte (D3). The adapter knows it by its two parameters and its missing `prototype` (V/app.ts:61-68), and calls it with its own `h`. That `h` returns a `{ component, props, children }` description, not a rendered tree. The adapter compares each level of the description by component with the previous page's and keeps the levels that match mounted.
- `App` holds `{ component, key }` in one signal and the `setLayoutProps` snapshot in another. A memo turns them, the page store and the default layout into a tree of `{ component, props, children, key, name }` nodes (`src/renderTree.ts`). `Render` (`src/Render.tsx`) mounts it recursively. A layout level reads its props through the latest node, so a mounted layout sees new props. The page is the leaf, and a keyed `<Show>` re-creates it when its `key` changes. A layout's props are a `merge` view over the page store, so they read live without a copy.
- Unlike React (R/App.ts:137-141), `App` applies the `initialRender` swap, as Vue does (V/app.ts:162-170 has no `initialRender` check). The swap adds `rescuedProps` (C/page.ts:39), `rememberedState` (C/initialVisit.ts:78, C/page.ts:122) and possibly the URL hash (C/initialVisit.ts:69, :104) to the store. A page that core decrypted on back/forward arrives through a non-initial swap (C/initialVisit.ts:44). `initialComponent` is required in `InertiaAppProps`, because the render tree needs a page from the first render.
- Every hook in the contract except `useRemember` returns one object with getters. A component body runs once, so a destructured value would never update.

## Router and Link

Slice 3b completes `src/Link.tsx` and changes nothing else in `src`. `router` is core's, and the manual, client-side and view-transition visits already work through `swapComponent`, so the only gap the suite found was the Link.

- `Link` is one component with no separate `createLink` primitive, because it has one caller. Its body is a set of memos over `props`: `method`, `resolvedComponent`, `tag`, `[url, data]`, `baseParams`, `visitParams` and `prefetchModes`. It reads `props.x` inside them and never destructures, so a prop that changes after mount reaches the next event (`tests/links.spec.ts:1283`, `:1292`, `:1311`). React gets the same effect from `useMemo` dependency lists (R/Link.ts:74-224).
- One `inFlight` count signal drives `data-loading`. The wrapped `onStart` adds one and the wrapped `onFinish` removes one, as in React (R/Link.ts:71, :144-151, :330). The user's `onStart` and `onFinish` run inside the wrappers.
- Visit callbacks pass straight from `props` into `visitParams`, with no `noop` defaults. Core falls back to its own no-op for a missing callback (`@inertiajs/core@3.11.0 dist/index.js:4074`), so React's `noop` default adds nothing.
- The handler set comes from a table keyed by prefetch mode, `regular`, `hover` or `click`, chosen by a memo and spread onto the element (R/Link.ts:238-329). `hover` wins when both are listed, as in React. A custom `as` component must spread its props onto its element, because a Solid component that binds `onClick={props.onClick}` keeps the handlers it had at mount when `prefetch` changes later. A `click` link visits on mouseup or keyup and only prefetches on mousedown or keydown.
- Prefetch props reach core the way React's do. `cacheFor` defaults to `config.get('prefetch.cacheFor')`, or to 0 for a link that prefetches on click only (R/Link.ts:196-210). Mount prefetching is an effect on a boolean memo of whether the modes include `mount`, so a new array with the same modes does not re-schedule it, and it clears its timer on cleanup. Hover prefetching clears its timer on mouseleave, on click and on unmount. The prefetch cache itself belongs to slice 3g.
- A `component` prop, or `instant` with a `{ url, method, component }` pair resolved by core's `resolveUrlMethodPairComponent`, is passed on as `component` in the visit (R/Link.ts:78-88). `pageProps` goes with it.
- `tests/client-side-visits-props.spec.ts:155` needed a change in the test-app page, not the adapter. A visit assigns a changed top-level prop as a whole (D1), so an effect that reads `props.profile.avatar` re-runs when `profile.name` changes, because effects never compare (CS:117). The port of `ReplacePropRerender` reads the prop through a `createMemo`, which compares by identity as React's `memo` does, and core keeps the identity of the untouched `avatar`.

## Page data: usePage, useProp, flash and shared props

Slice 3c implements `src/useProp.ts` and adds no other adapter code. `usePage()`, flash, shared props and BigInt data already worked through the page store from slice 3a.

- `usePage()` returns the page store that `App` provides. Shared props arrive inside `page.props` on every response, and a visit assigns them like any other top-level prop (D1). A reader of `page.props.auth.user.name` re-runs when a response assigns `auth`. Core keeps the old object for a deep-equal prop only when the component is unchanged (C/response.ts:442-454), so a visit to another component always re-runs it.
- `page.flash` lives in the same store. Core passes it to `swapComponent` with the page and calls the `onFlash` init option on a flash-only change, such as `router.flash()`. `App` writes it in both places. Core fires the global `flash` event and the per-visit `onFlash` callback itself.
- BigInt page data is core's. Core parses the response, and the store holds the values unchanged.
- `useProp(name)` returns `{ value, loading, loaded }` getters, ported from Svelte (S/useProp.svelte.ts). `value` and `loaded` read `get(page.props, name)` from `es-toolkit/compat`, the dot-path reader core uses, so they track the store down to the read path. `loading` is a signal that each call owns. It starts from `propRefreshes.isRefreshing(name)` and syncs on `propRefreshes.onChange`. The subscription runs in `onSettled`, which re-reads once after subscribing, because a refresh can start between the first render and `onSettled`. On the server nothing subscribes.
- `useProp` has no hydration branch yet. Vue and Svelte start `loading` at `false` while hydrating and sync on mount (V/useProp.ts:21-36). Slice 3i adds it with the `hydrated` signal.
- `es-toolkit` is now a dependency, at core's range (`^1.33.0`).

The Laravel example in `examples/laravel` uses the adapter through `workspace:*`. It has no database. `HandleInertiaRequests::share()` returns a fixture `auth.user`, and `POST /flash` calls `Inertia::flash()` and redirects back. Its TypeScript runs under the root `pnpm typecheck` and `pnpm lint`.

## Forms: useForm, Form, useFormContext

Slice 3e builds `src/useFormState.ts`, `src/useForm.ts` and `src/Form.tsx`, split as React's are (R/useFormState.ts, R/useForm.ts, R/Form.ts). `useFormState` holds the state that `useHttp` shares. `useForm` adds the router submit. `Form` is `useForm({}).withPrecognition(...)` plus DOM collection, as React's is (R/Form.ts:97-112).

- The form is one stable object. State members are getters, methods never change, and `dontRemember`, `optimistic`, `withPrecognition` and the precognition methods return that same object. React rebuilds the object on every render (R/useFormState.ts:345-361).
- `data`, `errors` and `defaults` are stores, so `form.data.name` re-runs only for `name`. `isDirty` is a memo of `!isEqual(deep(data), deep(defaults))` (R/useFormState.ts:347). `deep` tracks every nested read and returns a plain copy.
- `submit`, a functional `setData`, `setDefaults`, `reset` and `transform` must see a `setData` from the same tick. A store read lags its write until the next flush (CS:85), and React keeps `dataRef` for this (R/useFormState.ts:149-168). Here `snapshot` reads the pending writes, so a plain copy of the stores is the one source for logic, and no `flush()` runs in the middle of a handler. `snapshot` shares unchanged subtrees with the store, so `useFormState` returns `cloneDeep(snapshot(store))`, and a `transform` that mutates its argument cannot corrupt the store.
- `setData('a.b', v)` writes the draft with `set`, so only readers of that path re-run. The function and object forms replace the whole data, because React's object form replaces and does not merge (R/useFormState.ts:170-181).
- `setError` and `clearErrors` write the store first and then tell the validator. The validator answers with `errorsChanged`, whose errors win, as in React (R/useFormState.ts:251-290, :406-413).
- The six verbs come from one `verbs` table that maps to `submit(verb, url, options)` (R/useForm.ts:242-252). Core's `Method` is a type only, so the table is the list.
- Precognition is wired in `useFormState`: `createValidator` with its events written to signals, and the precognition members assigned onto the same object when `withPrecognition` runs (R/useFormState.ts:380-450). `tests/precognition.spec.ts` belongs to slice 3j.
- `useForm('key', data)` restores `${key}:data` and `${key}:errors` with `router.restore` and saves them in an effect over `deep(store)` with `router.remember`. `dontRemember` leaves out top-level keys only, as React does (R/useRemember.ts:9-24, R/useForm.ts:126-132). The exported `useRemember` stays a stub for slice 3h.
- React's `isMounted` is an `onCleanup` flag that also clears the `recentlySuccessful` timer. `Form` adds its input listeners in `onSettled` and returns their teardown and the `cancelOnUnmount` call from it.
- `Form` reads every prop where it uses it (as `Link` does), so a prop that changes after mount affects the next submit. It calls `props.ref` once with the slot object, and renders its children at the insertion point under `<FormContext>`. A memo in the component body would create them outside the provider, and `useFormContext()` would find nothing. The dirty flag is a plain signal write, where React defers it with `startTransition` (R/Form.ts:34-37).
- Effects over `form.errors` do not re-run when `setError` runs, because the getter returns the same store. React's `useEffect([form.errors])` re-runs because React replaces the object. The Events test-app page reads `deep(form.errors)` for this, and pushes `snapshot(form.errors)` from the callbacks in `errorsSetOnError`, as Svelte's page does (`packages/svelte/test-app/Pages/FormHelper/Events.svelte:92-110`). React's effect runs after `onFinish`, which is inferred to be because React renders on a later task. A Solid effect runs after the next microtask, and the run saw `onError`.

## Partial reloads, deferred, merged and once props

Slice 3f implements `src/Deferred.tsx` and changes nothing else in `src`. Partial reloads, merge, deep-merge, match-on-key, nested and once props are core's. Core resolves them into the page it hands to `swapComponent` (`mergeProps` and the once-props carry-over, C/response.ts:456-491, :558-562), so the page store from slice 3a needed no change, and the D1 assignment passes every spec for them.

- `Deferred` has three states, `children`, `rescued` and `fallback`. One memo returns the tag from the page store alone, and `<Switch>` renders by it, so a change of `page.props` that leaves the tag alone does not re-create the children. The `rescued` branch reads `props.rescue` once and falls back to `props.fallback` when it is empty, which is React's rule that a rescued prop with no `rescue` renders the fallback (R/Deferred.ts:72-79). The memo does not read `props.rescue`, so the page decides the tag and a `rescue` slot is built only when it renders. React reaches the same render with two `useMemo` booleans and early returns (R/Deferred.ts:64-79).
- A prop counts as loaded when `get(page.props, key) !== undefined`, with the dot-path reader from `es-toolkit/compat` that React and core use (R/Deferred.ts:2, :64). A key in `page.rescuedProps` renders `rescue` when the prop is given, and `fallback` otherwise (R/Deferred.ts:65-77).
- `reloading` is a memo over one signal that holds the set of visits in flight. A `start` event adds its visit when `preserveState` is true, the URL matches the current one without query or hash, and `partialReloadRequestsSomeProps(visit, keys)` holds (R/Deferred.ts:35-46). A `finish` event removes it, and core fires `finish` for a cancelled visit too (C/request.ts:182-191), so a cancelled reload clears the flag (`tests/deferred-props-cancellation.spec.ts`). React keeps the visits in a ref next to a boolean state and has to keep the two in step (R/Deferred.ts:27-28, :53). The set is replaced on every change, because a signal compares by identity.
- The listeners register in `onSettled` with no `window` check, as `Link` and `Form` do (`src/Link.tsx:228`, `src/Form.tsx:264`), because `onSettled` never runs on the server. They return their removal and read `keys()` when an event fires, so a change of `data` needs no re-registration. React re-registers and empties its ref when `keys` change (R/Deferred.ts:57-62). `useProp` still keeps a `typeof window` guard, which is out of scope here.
- The component reads every prop lazily. The `data` guard runs once under `untrack` and throws as React's does (R/Deferred.ts:19-25). The `fallback` guard is a presence check, `!('fallback' in props)`, as Vue's `!slots.fallback` and Svelte's `!fallback` are (V/deferred.ts:60-62, S/components/Deferred.svelte:54-58). It does not read the value, so the guard builds no fallback JSX. A function slot that takes a parameter (`children`, `rescue`) runs under `untrack`, and `slot.reloading` is a getter, so a render function reads the flag where it uses it. A function with no parameters, such as the accessor a lone `<For>` or `<Show>` child compiles to, passes through uncalled, so the `<Switch>` keeps tracking it. This is Solid's own test, `typeof child === 'function' && child.length > 0` (`solid-js@2.0.4 dist/solid.dev.js`, `Show` and `Match`).
- The nested-props `WhenVisible` test (`tests/nested-props.spec.ts:158`) stays failing. It needs `WhenVisible`, which is slice 3g.

## Where Solid 2.0 async applies

In Solid 2.0 a computation that returns a promise is async. A read before the first value throws `NotReadyError` to the nearest `<Loading>`, and `isPending` reports a change in flight (CS "Async", `solid-js@2.0.4 types/client/flow.d.ts`).

- Inertia gives the adapter no promise to read. Core resolves the page component and then calls `swapComponent` (C/page.ts:212-216, :302). Core reports deferred props, reloads and form progress through page fields and visit callbacks. The adapter therefore holds `processing`, `reloading`, `fetching` and `polling` in signals that those callbacks write. None of them is an `isPending` read.
- A page can use async memos and `<Loading>` without help from the adapter. `App` adds no `<Loading>` of its own.
- When a new page reads async data outside a `<Loading>`, Solid keeps the previous content until the data lands. This is an inference from `@solidjs/signals@2.0.4 README.md:123`. Core continues the visit as soon as the swap promise resolves (C/page.ts:302), so this case needs a test before the adapter documents it.
- `submit` must send the result of a `setData` call made in the same tick. Reads lag writes (CS:85), so `submit` flushes first or reads a plain copy.

## SSR

- `createInertiaApp` resolves the page component before it renders, as React does (R/createInertiaApp.ts:161). `renderToString` is synchronous and renders `<Loading>` fallbacks ([solidjs/solid `documentation/solid-2.0/12-ssr-http.md`](https://github.com/solidjs/solid/blob/main/documentation/solid-2.0/12-ssr-http.md)). `await renderToStream(...)` resolves to the settled HTML string (WS:326-344). `render` takes either and is awaited (D4).
- The body is core's `buildSSRBody(id, page, html)` (C/ssrUtils.ts:4-7). The head is the `string[]` that core's head manager passes to `onHeadUpdate`, as in React (R/App.ts:108-115). Solid's own head collection, `useHead` with the `onHead` render option, delivers one string that also carries preloads and styles (WS:227-262). The adapter does not use it.
- In the browser, the adapter calls `hydrate` when the root element has `data-server-rendered` and `render` otherwise (R/createInertiaApp.ts:238-242). The initial page comes from core's `getInitialPageFromDOM(id)`.
- `WhenMounted` and `useProp` read a `hydrated` signal that `App` provides and sets in `onSettled`, as Vue and Svelte do (V/app.ts:153-157). `isHydrating()` is not reactive (`solid-js@2.0.4 types/client/hydration.d.ts:82-93`), so it cannot switch the view.
- `@inertiajs/vite` accepts the adapter through its `frameworks` option (`packages/solid/test-app/solidFramework.ts`). The Solid plugin runs with `ssr: true`, so the client output can hydrate.

## Deliberately different from the React adapter

| React at v3.11.0 | Solid adapter | Reason |
| --- | --- | --- |
| `strictMode` option (R/createInertiaApp.ts:118, :146-148) | No option | Solid has no StrictMode. |
| `String(value)` on every `Head` child attribute (R/Head.ts:55) | The attribute's DOM semantics: `undefined`, `null` and `false` drop it, `true` writes an empty value | Solid JSX compiles to DOM nodes, so `Head` reads attributes off real elements. The test app passes the strings the spec expects. |
| `withApp(element, { ssr, page })` (R/createInertiaApp.ts:37-40) | `withApp(app, { ssr, page })`, where `app` is a thunk | Solid builds the tree where the JSX runs, so the wrapper must call `app()` inside its provider (the contract). |
| A non-`preserveState` visit sets `key: Date.now()` to remount the page (R/App.ts:151, :187) | The page component is re-created explicitly | Solid has no `key` prop and no reconciler. |
| A render-function layout is `(page) => JSX`. React calls it once with the props and treats an element result as a render function (R/App.ts:45-51, :193-198) | `(h, page) => h(Layout, [page])`, as in Vue and Svelte (D3) | Solid JSX renders when it runs and has no `isValidElement`, so the adapter cannot see which layout an arrow renders. |
| Layouts persist because React keeps an element whose type is unchanged (R/App.ts:224-235) | Each layout level stays mounted while its component is the same function | Solid does not diff, so the adapter compares the functions. |
| `router.init` in the render body behind a module flag, with a placeholder swap and a replay (R/App.ts:53-63, :119-133) | `router.init` once in the `App` body, client only | A Solid component body runs once, and module state leaks across SSR requests. |
| `flushSync` around the swap (R/App.ts:147). `startTransition` for the dirty flag (R/Form.ts:34-37, :162) | `flush()` after the swap. No transition call | `flush()` drains writes synchronously (CS:164). Solid 2.0 removed `startTransition` (CS removed table). |
| `forwardRef` on `Form`, `Link` and `InfiniteScroll`, and `useImperativeHandle` on `Form` and `InfiniteScroll` (R/Form.ts:52, :317, R/Link.ts:29, R/InfiniteScroll.ts:81, :272) | `ref` is a callback prop | Solid passes `ref` as a prop, and refs are callbacks (CS "Refs and directives"). |
| `RefObject` for `startElement` and its siblings (R/InfiniteScroll.ts:25, :65-67). `MutableRefObject` for the exclude keys of `useRemember` (R/useRemember.ts:7) | A getter in each place | Solid has no `{ current }` objects. |
| The form object is rebuilt on every render, and a `dataRef` keeps `setData` and `post` consistent in one tick (R/useFormState.ts:149-168, :345-361) | One stable object with getters. `submit` reads `snapshot` of the stores | The body runs once. The same-tick tests are React-only (`tests/README.md`). Slice 3e ran the six form tests among them with the guard lifted, and they pass. |
| `usePage()` returns the page object of the current render (R/usePage.ts:5-12) | `usePage()` returns one live store | The value must update without a re-render. |
| `Deferred` keeps its reload visits in a ref and a `reloading` boolean state, and re-registers its router listeners when `data` changes (R/Deferred.ts:27-28, :34-62) | One signal holds the set of visits and `reloading` derives from it. The listeners register once and read `keys()` per event | One source of truth, and the body runs once. A listener that reads the current keys needs no re-registration. |
| `WhenMounted` uses `useSyncExternalStore` snapshots (R/WhenMounted.ts:8-16) | A `hydrated` signal from context | Solid has no per-component server snapshot. |

The Reserved Keys test (`tests/form-helper.spec.ts:1235`) stays an expected failure. It needs form fields on the form object, as in Vue (V/useForm.ts:40-48), and the Solid form keeps them under `form.data` as React does. The 11 React-only tests skip under `PACKAGE=solid` (`tests/README.md`), so the adapter needs its own tests for same-tick `setData`, `setData` re-renders and `setDefaults`, arrow and function-declaration layouts, array layouts, and child state in `<Form>`. Slice 3e checked the form ones by running those specs with the guard lifted, from a scratch copy outside `tests/`.

## Decisions

Each of these is low-stakes and can be overruled. D1 to D6 were open forks. The orchestrator decided them under the operator's rule that agents leave no design fork open for the operator, and broke ties by idiomatic Solid 2.0 first, the official adapters' behaviour second, and the simpler option third. The order applies only among options that keep documented behaviour.

1. `useForm` and `useHttp` keep React's shape, with data under `form.data`. The contract fixes this. Solid 2.0 removed `createMutable` (CS removed table), so top-level assignment as in Vue or Svelte would need a hand-written accessor per field.
2. `form.data` and `form.errors` are stores, so a read of `form.data.name` re-runs only when `name` changes.
3. `useRemember` returns a signal tuple (the contract), and its third argument is a getter.
4. `App` and the six React-named types missing from the stub are exported. The stub's extra prop types, such as `FormProps` and `DeferredProps`, stay.
5. `createForm`, the `inertia` action and `page` are not taken. `createForm` is three lines if you want it later.
6. `config` is core's `config` with no `extend`, because the adapter adds no keys.
7. `Head` uses core's head manager, not Solid's `useHead`. The specs check `data-inertia` and `head-key`. Core's manager matches tags by `data-inertia`. `Head` turns `head-key` into `data-inertia` and its children into HTML strings itself, as React's does (R/Head.ts:98-117).
8. `withApp` receives `{ ssr, page }` as in React. The stub types only `{ page }` today.
9. A bare arrow function with at most one parameter on `Page.layout` is a callback over page props, as in React and Vue (R/App.ts:45-51, V/app.ts:206-210). Two parameters make it the render function of D3. An arrow component goes in an array, as the [layouts page](https://inertiajs.com/docs/v3/the-basics/layouts) says. A function declaration works bare. A function that the default `layout` option returns is always a component, as in React (R/App.ts:213-217).
10. `solid-js` and `@solidjs/web` stay peer dependencies, because Solid requires a single `solid-js` install (CS:602).

### Design forks, decided

**D1. A visit assigns each top-level prop into the page store.**
- Rejected B. `reconcile` matches list items by a key, `id` by default, which core never does, and its effect on merge, once and optimistic props is untested.
- Rejected C. One signal per top-level prop loses tracking below the top level and adds adapter code.
- Reason. A store with fine-grained reads and no extra signals is the Solid 2.0 shape. Assignment matches core's replace semantics and its reuse of deep-equal props when the component is unchanged (C/response.ts:442-454), which `tests/pages.spec.ts:10` requires. The cost is that a changed prop replaces its whole subtree, so a `<For>` over a reloaded list re-creates every row. Revisit B only with a measured case that also keeps the suite green.

**D2. A deferred prop that has not arrived is `undefined`.** `<Deferred>` checks its keys and `rescuedProps`, as React does (R/Deferred.ts:32, :64-67).
- Rejected B. A read of a missing deferred prop throws `NotReadyError`, and `<Deferred>` is a `<Loading>`.
- Reason. B is the more Solid-native shape, but it changes documented behaviour. A read outside a boundary holds the first mount (WC:162-176), so the page would not render before its deferred props arrive, and `renderToString` could only emit fallbacks. The [deferred props page](https://inertiajs.com/docs/v3/data-props/deferred-props) says that deferred data loads "after the initial page render", and the official adapters render the page first. Pages can still use their own async memos and `<Loading>`.

**D3. A render-function layout is `(h, page) => h(Layout, [page])`, as in Vue and Svelte (V/app.ts:198-199, S/components/App.svelte:102-115).**
- Rejected A. With React's `(page) => JSX`, the adapter cannot see which layout the arrow renders, and Solid has no `isValidElement`. It cannot keep that layout mounted from page A to page B, so it fails `tests/pages.spec.ts:27`, which runs under `PACKAGE=solid`.
- Rejected C. No render function drops a feature that the [layouts page](https://inertiajs.com/docs/v3/the-basics/layouts) documents. That page shows only React's form. The `(h, page)` form is in the Vue and Svelte sources and test apps.
- Reason. Vue and Svelte use this form. Its arity identifies it without a call, and the described component tells the adapter which layout to keep, so it can pass that test.
- Follow-up, done in slice 3a. The render-function line of the contract, the `ResolvedComponent` member (`packages/solid/src/types.ts`, `LayoutResolver`) and the 17 test-app pages that set `layout` to `(page: JSX.Element) => ...` use the `(h, page)` form. `grep -rlE "layout\s*=\s*\(page(: JSX.Element)?\)\s*=>" packages/solid/test-app/Pages` now lists nothing.

**D4. On the server, `render` is any `(fn) => string | PromiseLike<string>`, and the adapter awaits it.**
- Rejected A. `renderToString` alone renders `<Loading>` fallbacks for async memos.
- Rejected C. Always `renderToStream` breaks `ssr.tsx` and `solidFramework.ts`, which pass `renderToString`.
- Reason. Solid 2.0's async SSR is `renderToStream`, whose awaited result is the settled HTML (WS:326-344). Core's server still sends one JSON body (C/server.ts:127-131), so nothing streams to the browser. Awaiting `render` matches Vue, whose `render` returns a promise that the adapter awaits (V/createInertiaApp.ts:83, :257). A probe file that assigned both `renderToString` and `renderToStream` to this type passed `tsc` against `@solidjs/web@2.0.4`.
- Follow-up. The stub's `type Render = typeof renderToString` widened to this type in slice 3a (`packages/solid/src/createInertiaApp.ts:24`). The Vite template and the test app's `ssr.tsx` and `solidFramework.ts` stay on `renderToString` until a hydration test with `renderToStream` passes. Slice 3i adds that test.

**D5. The package keeps the working name `@inertia-solid/solid` and stays `"private": true`.** The public name is settled with the publish decision, which Marc reserved.
- Reason. No publish is in scope, and a rename before publishing is a find-and-replace. Every other option depends on npm. Unscoped `inertia-solid` needs a lookup that may hit a community adapter, which the project forbids. An `inertia-solid` organisation or an owned scope needs an account that only Marc can create.
- `@inertiajs/solid` is upstream's to give. The Vite plugin's docs use that name as their example (`inertiajs/inertia@v3.11.0 packages/vite/src/index.ts:54-72`).

**D6. `/echo` requires `echo({ resolve })`, where `resolve` returns the app's Echo instance.**
- Rejected B. A default of `window.Echo` adds a global that the adapter cannot type.
- Rejected C. A Solid binding with its own `configureEcho` is a second package's worth of API.
- Reason. Core treats a given `resolve` as configured (C/echo.ts:159-168), and the test app already calls it this way (`packages/solid/test-app/app.tsx:42`). The official adapters' bare `echo()` relies on `@laravel/echo-<framework>` (R/echo.ts:1-9), and `@laravel/echo-solid` does not exist on npm (checked 2026-11-29). Requiring `resolve` is the simplest option and fully typed. Core's `EchoOptions` keeps `resolve` optional (C/echo.ts:150-152). The Solid `EchoOptions` makes it required, and the README will state that a bare `echo()` is unsupported.
