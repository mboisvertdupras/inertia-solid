import type {
  CreateInertiaAppOptions,
  CreateInertiaAppOptionsForSSR,
  InertiaAppSSRResponse,
  LayoutCallbackReturn,
  LiveAppOption,
  Page,
  PageProps,
  SharedPageProps,
} from '@inertiajs/core'
import type { JSX, renderToString } from '@solidjs/web'
import type { Component } from 'solid-js'
import { notImplemented } from './notImplemented'

type Layout = Component<{ children: JSX.Element }>

/** Picks persistent layouts from the shared page props. */
export type LayoutCallback = (props: SharedPageProps) => LayoutCallbackReturn<Layout>

/** A page component. Its static `layout` is a layout, a list or map of them, a callback, or `(page) => JSX`. */
export type ResolvedComponent = Component<never> & {
  layout?: LayoutCallbackReturn<Layout> | LayoutCallback | ((page: JSX.Element) => JSX.Element)
}

type Shared = PageProps & SharedPageProps
type Render = typeof renderToString
type Resolve<S extends PageProps> = (name: string, page?: Page<S>) => ResolvedComponent | Promise<ResolvedComponent>
type Setup<S extends PageProps, El> = {
  el: El
  App: Component<{ initialPage: Page<S> }>
  props: { initialPage: Page<S> }
}

/** Server rendering through `createServer`: the caller passes the page and Solid's `renderToString`. */
type ServerOptions<S extends PageProps> = CreateInertiaAppOptionsForSSR<
  S,
  Resolve<S>,
  Setup<S, null>,
  JSX.Element,
  object
> & { render: Render }

/**
 * Browser mounting through `setup`, or the vite plugin's zero-config mode. `withApp` wraps the app on both
 * sides; `app` is a thunk so Solid creates the tree inside the wrapper: `<Ctx value={v}>{app()}</Ctx>`.
 */
type BrowserOptions<S extends PageProps> = CreateInertiaAppOptions<Resolve<S>, Setup<S, HTMLElement>, void, object> & {
  page?: Page<S>
  withApp?: (app: () => JSX.Element, context: { page: Page<S> }) => JSX.Element
} & LiveAppOption

export default function createInertiaApp<S extends PageProps = Shared>(
  options: ServerOptions<S>,
): Promise<InertiaAppSSRResponse>
export default function createInertiaApp<S extends PageProps = Shared>(
  options?: BrowserOptions<S>,
): Promise<void | ((page: Page<S>, render: Render) => Promise<InertiaAppSSRResponse>)>
export default function createInertiaApp(): never {
  return notImplemented('createInertiaApp')
}
