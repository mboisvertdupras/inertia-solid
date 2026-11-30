# Solid test app

Page-for-page port of Inertia's React test app (`packages/react/test-app` at v3.11.0), written in Solid 2.0 JSX
against `@inertia-solid/solid`. The Playwright specs in `tests/` drive it, so the rendered DOM, class names, ids,
`data-testid`s, text and `window.*` hooks must match the React page exactly. Only the code that produces them changes.

Adapter exports: `createInertiaApp`, `App`, `usePage`, `useProp`, `setLayoutProps`,
`resetLayoutProps`, `Link`, `Head`, `useForm`, `Form`, `useFormContext`, `Deferred`, `usePoll`, `usePrefetch`,
`WhenVisible`, `WhenMounted`, `useRemember`, `useHttp`, `echo` (`/echo`, `resolve` required), server rendering (`/server`)
and the core re-exports (`router`, `config`, `http`, `progress`, `socketId`). A port is done when `pnpm typecheck`, `pnpm lint` and `pnpm build` pass and it reads
like the React page.

```sh
pnpm typecheck                                  # repo root: adapter + test app
pnpm lint                                       # repo root: oxlint
cd packages/solid/test-app && pnpm build        # also build:ssr, build:ssr-auto
```

## Layout rules

- One file per React page, same path under `Pages/`, default export. `import.meta.glob('./Pages/**/*.tsx')` picks it up.
- Import the adapter as `@inertia-solid/solid` (server: `/server`, echo: `/echo`) and core types from `@inertiajs/core`.
- Solid 2.0 is not 1.x and not React. Read `node_modules/solid-js/CHEATSHEET.md` before writing a page.
  Imports come from `solid-js` and `@solidjs/web` (`JSX`, `render`, `hydrate`), never `solid-js/web` or `solid-js/store`.

## React to Solid

| React                                       | Solid 2.0                                                                                  |
| ------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `({ a, b }) =>` props destructuring         | `(props) =>` and read `props.a`. Defaults with `merge({ a: 1 }, props)`.                   |
| `children`, `React.ReactNode`               | `props.children`, `JSX.Element` (from `@solidjs/web`)                                      |
| `useState(0)`                               | `const [n, setN] = createSignal(0)`, read `n()`. Reads lag writes until the microtask.      |
| object state, `setForm({...f, a})`          | `createStore` with a draft setter: `setStore((s) => { s.a = 1 })`                          |
| `useEffect(fn, [])`                         | `onSettled(() => { ...; return cleanup })`                                                 |
| `useEffect(fn, [dep])`                      | `createEffect(() => dep(), (v) => { ... })`. Never write a signal in the compute function. |
| `useMemo`, `useCallback`                    | `createMemo`, a plain function                                                             |
| `useRef` for an element                     | `let el!: HTMLElement` and `ref={(e) => (el = e)}`. Refs are callbacks.                    |
| `useRef` for a mutable value                | a plain `let`                                                                              |
| `useId()`                                   | `createUniqueId()`                                                                         |
| `<Ctx.Provider value={v}>`                  | `<Ctx value={v}>`; `useContext(Ctx)`                                                       |
| `items.map((x) => <Row key={x.id} />)`      | `<For each={items}>{(x, i) => <Row />}</For>` (`x` is a value, `i` is an accessor)         |
| `cond && <A />`, `cond ? <A /> : <B />`     | `<Show when={cond} fallback={<B />}><A /></Show>`                                          |
| `className`, `htmlFor`                      | `class`, `for`. Conditional classes use `class={["a", { b: flag() }]}`, no string joins.   |
| `tabIndex`, `autoFocus`, `readOnly`, `colSpan` | lowercase: `tabindex`, `autofocus`, `readonly`, `colspan`. Events stay `onClick`.        |
| `style={{ backgroundColor: 'red' }}`        | kebab-case keys: `style={{ 'background-color': 'red' }}`                                   |
| `dangerouslySetInnerHTML={{ __html: h }}`   | `innerHTML={h}`                                                                            |
| `(e: React.MouseEvent) =>`                  | `(e: MouseEvent) =>` (native events)                                                       |
| `<input onChange>` on text, textarea        | `onInput`. React's `onChange` fires per keystroke, Solid's fires on commit.                |
| `<input onChange>` on checkbox, radio, select | `onChange` is fine                                                                       |
| `<input value={x} onChange>`                | `value={x()}` and `onInput`. Typed text is not reverted if the signal is unchanged.        |
| reading a prop or state in the render body  | The body runs once. Do not read a signal or `props.x` in it (dev warning); read it in JSX, a memo or an effect compute. |
| `window._x = props.x` in the body           | `createEffect(() => props.x, (v) => { window._x = v })`. Assigning the props object itself is fine. |
| `StrictMode`                                | none; `strictMode` has no counterpart (see `app-unified.tsx`)                              |

Event handler expressions bind once: `onClick={a() ? f : g}` does not re-evaluate. Decide inside a stable handler.

## Adapter contract

Page components take the page props as one reactive `props` object. A static `layout` property sets a persistent
layout, as in the official adapters:

```tsx
Page.layout = SiteLayout                                   // component taking props.children
Page.layout = [SiteLayout, NestedLayout]                   // nested
Page.layout = (h, page) => h(SiteLayout, [page])           // render function; nest as h(Outer, [h(Inner, [page])])
Page.layout = () => ({ app: { component: AppLayout, props: { title: 'x' } } })   // callback / named
```

A bare arrow with at most one parameter is a callback, so an arrow component goes in an array, `[ArrowLayout]`, or in
the render function. A function declaration works bare. In the browser, a callback that returns DOM nodes logs an
`[Inertia]` warning and the page renders without the layout (`Pages/SolidAdapter/ArrowLayout.tsx`).

Reactive objects. These return one object whose state members are getters. Read them in JSX, a memo or an effect
compute. Never destructure: `const { start, polling } = usePoll(...)` freezes `polling`. Keep the object and read `poll.polling`.

| Adapter API                      | Shape                                                                                                  |
| -------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `usePage<T>()`                   | `Page<T>`; read `page.props.x`                                                                         |
| `useForm`, `useHttp`             | same member names as React's `InertiaFormProps`: `form.data.name`, `form.setData(...)`, `form.errors`, `form.processing`, `form.post(...)` |
| `useFormContext()`               | the form's ref object, or `undefined` outside a `<Form>`; same members as the slot                    |
| `<Form>{(slot) => ...}</Form>`   | `slot.errors`, `slot.processing`, `slot.reset()`, ...; read as `slot.x`, never `({ errors }) =>`       |
| `<Form ref={(f) => (form = f)}>` | `ref` is a callback receiving `FormComponentRef`; same for `<InfiniteScroll ref>`                      |
| `useProp<T>(name)`               | `{ value, loading, loaded }` getters: `orders.value`                                                   |
| `usePoll`, `usePrefetch`         | `{ start, stop, polling }`, `{ lastUpdatedAt, isPrefetching, isPrefetched, flush }`                    |
| `useRemember(init, key?)`        | a signal tuple: `const [data, setData] = useRemember({ name: '' })`, read `data().name`                |
| `<Deferred>`, `<WhenVisible>`    | children are JSX or a render function: `{(slot) => ...}`; `fallback` is JSX or a function              |
| `<InfiniteScroll>`               | `startElement` / `endElement` / `itemsElement` take a selector or a getter: `() => headerEl`            |
| `<Link as="button">`             | `as` is a tag name or a component                                                                      |
| `createInertiaApp({ withApp })`  | `withApp(app, { page })`: `app` is a thunk. Render `<Ctx value={v}>{app()}</Ctx>`, not `{app}`. Hydration ids are positional, so a server `withApp` needs the same wrapper on the client (`app.tsx` does it for `/ssr-auto/`). |

Typing a page: `export default (props: { users: User[] }) => ...`. Do not type it `Component<...>` unless it needs `layout`.

### Page props hooks in layouts

React assigns the `window._inertia_*_props` hooks in the render body, so they update on every render. Here they are assigned in an effect:

```tsx
const page = usePage()
createEffect(
  () => page.props,
  (pageProps) => {
    window._inertia_site_layout_props = pageProps
  },
)
```

`Layouts/SiteLayout.tsx`, `Layouts/FnSiteLayout.tsx`, `Layouts/NestedLayout.tsx` and the `Pages/PersistentLayouts/**` pages use this pattern. Pages such as `Pages/Visits/PartialReloads.tsx` use it too. The specs read these hooks after a visit, and a persistent layout stays mounted across visits. The effect re-runs only when the `page.props` read changes. The hooks therefore assume that the adapter exposes page props as a live reactive object. The adapter can replace the `page.props` object on each visit, which re-runs the effect. It can also update the object in place, so that the hook already holds the live object. Either way, a spec that reads a hook after a visit must see the new props. This is a contract the real adapter has to honour.

## Build config

- `solidFramework.ts` registers `@inertia-solid/solid` with `@inertiajs/vite` (`frameworks`), so `pages: './VitePages'`
  and the SSR entry transform work. Both vite configs import it.
- The Solid plugin runs with `ssr: true` so the client bundle can hydrate server-rendered markup.
- Ports: app server 13721, SSR server 13714, ssr-auto 13722.
