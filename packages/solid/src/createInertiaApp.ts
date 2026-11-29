import {
  config,
  configureLive,
  type CreateInertiaAppOptions,
  type CreateInertiaAppOptionsForSSR,
  exposeInterceptors,
  getInitialPageFromDOM,
  http as httpModule,
  type InertiaAppSSRResponse,
  type LiveAppOption,
  type Page,
  type PageProps,
  router,
  setupProgress,
  type SharedPageProps,
} from '@inertiajs/core'
import { hydrate, render as renderToDom, type JSX } from '@solidjs/web'
import { createComponent, type Component } from 'solid-js'
import App, { type InertiaAppProps } from './App'
import type { ResolvedComponent } from './types'

type Shared = PageProps & SharedPageProps
/** `renderToString` and `await renderToStream(...)` both fit: the adapter awaits the result. */
type Render = (fn: () => JSX.Element) => string | PromiseLike<string>
type Resolved = ResolvedComponent | { default: ResolvedComponent }
type Resolve<S extends PageProps> = (name: string, page?: Page<S>) => Resolved | Promise<Resolved>
type Setup<S extends PageProps, El> = {
  el: El
  App: Component<InertiaAppProps<S>>
  props: InertiaAppProps<S>
}

/** Server rendering through `createServer`: the caller passes the page and Solid's `renderToString`. */
type ServerOptions<S extends PageProps> = CreateInertiaAppOptionsForSSR<
  S,
  Resolve<S>,
  Setup<S, null>,
  JSX.Element,
  object
> & { render: Render; live?: undefined; withApp?: undefined }

/**
 * Browser mounting through `setup`, or the vite plugin's zero-config mode. `withApp` wraps the app on both
 * sides; `app` is a thunk so Solid creates the tree inside the wrapper: `<Ctx value={v}>{app()}</Ctx>`.
 */
type BrowserOptions<S extends PageProps> = CreateInertiaAppOptions<Resolve<S>, Setup<S, HTMLElement>, void, object> & {
  page?: Page<S>
  render?: undefined
  withApp?: (app: () => JSX.Element, context: { ssr: boolean; page: Page<S> }) => JSX.Element
} & LiveAppOption

const serverRenderingIsNotImplemented = (): never => {
  throw new Error('not implemented: server rendering (slice 3i)')
}

export default function createInertiaApp<S extends PageProps = Shared>(
  options: ServerOptions<S>,
): Promise<InertiaAppSSRResponse>
export default function createInertiaApp<S extends PageProps = Shared>(
  options?: BrowserOptions<S>,
): Promise<void | ((page: Page<S>, render: Render) => Promise<InertiaAppSSRResponse>)>
export default async function createInertiaApp<S extends PageProps = Shared>({
  id = 'app',
  resolve,
  setup,
  title,
  progress = {},
  page,
  render,
  defaults = {},
  nonce,
  http,
  layout,
  live,
  serverHead,
  withApp,
  dev = !!import.meta.env?.DEV,
}: ServerOptions<S> | BrowserOptions<S> = {}): Promise<
  void | InertiaAppSSRResponse | ((page: Page<S>, render: Render) => Promise<InertiaAppSSRResponse>)
> {
  config.replace(defaults)

  if (nonce) {
    config.set('nonce', nonce)
  }

  if (http) {
    httpModule.setClient(http)
  }

  if (live) {
    configureLive(live)
  }

  if (dev) {
    exposeInterceptors()
  }

  if (typeof window === 'undefined') {
    // The Vite plugin's SSR transform calls createInertiaApp without a page and renders later
    return !page && !render ? async () => serverRenderingIsNotImplemented() : serverRenderingIsNotImplemented()
  }

  const resolveComponent = (name: string, page?: Page) =>
    Promise.resolve(resolve!(name, page as Page<S> | undefined)).then((module) => (typeof module === 'function' ? module : module.default))

  const initialPage = page ?? getInitialPageFromDOM<Page<S>>(id)!

  const [initialComponent] = await Promise.all([
    resolveComponent(initialPage.component, initialPage),
    router.decryptHistory().catch(() => {}),
  ])

  const props: InertiaAppProps<S> = {
    initialPage,
    initialComponent,
    resolveComponent,
    titleCallback: title,
    defaultLayout: layout,
    serverHead,
  }

  const el = document.getElementById(id)!

  if (setup) {
    ;(setup as (options: Setup<S, HTMLElement>) => void)({ el, App, props })
  } else {
    const app = () => createComponent(App, props)
    const wrapped = withApp ? () => withApp(app, { ssr: false, page: initialPage }) : app

    if (el.hasAttribute('data-server-rendered')) {
      hydrate(wrapped, el)
    } else {
      renderToDom(wrapped, el)
    }
  }

  if (progress) {
    setupProgress(progress)
  }
}
