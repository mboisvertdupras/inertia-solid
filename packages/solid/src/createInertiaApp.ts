import {
  buildSSRBody,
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
import { generateHydrationScript, hydrate, render as renderToDom, type JSX } from '@solidjs/web'
import { createComponent, type Component } from 'solid-js'
import App, { type InertiaAppProps } from './App'
import type { ResolvedComponent } from './types'

type Shared = PageProps & SharedPageProps
/** `renderToString` and `await renderToStream(...)` both fit: the adapter awaits the result. */
type Render = (fn: () => JSX.Element, options?: { nonce?: string }) => string | PromiseLike<string>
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

  const scriptNonce = config.get('nonce')

  if (http) {
    httpModule.setClient(http)
  }

  if (live) {
    configureLive(live)
  }

  if (dev) {
    exposeInterceptors()
  }

  const isServer = typeof window === 'undefined'

  const resolveComponent = (name: string, page?: Page) =>
    Promise.resolve(resolve!(name, page as Page<S> | undefined)).then((module) => (typeof module === 'function' ? module : module.default))

  /** Renders `page` to `{ head, body }`. `renderApp` is the caller's `render`: it gets a thunk, so Solid builds the tree inside its root. */
  const renderOnServer = async (page: Page<S>, renderApp: Render): Promise<InertiaAppSSRResponse> => {
    let head: string[] = []

    const props: InertiaAppProps<S> = {
      initialPage: page,
      initialComponent: await resolveComponent(page.component, page),
      resolveComponent,
      titleCallback: title,
      onHeadUpdate: (elements) => (head = elements),
      defaultLayout: layout,
      serverHead,
    }

    const app = () => createComponent(App, props)
    const html = await renderApp(() =>
      setup
        ? (setup as (options: Setup<S, null>) => JSX.Element)({ el: null, App, props })
        : withApp
          ? withApp(app, { ssr: true, page })
          : app(),
      { nonce: scriptNonce },
    )

    // `hydrate` needs Solid's bootstrap (`_$HY`) in the document before the app script runs
    return { head: [generateHydrationScript({ nonce: scriptNonce }), ...head], body: buildSSRBody(id, page, html) }
  }

  if (isServer) {
    // The Vite plugin's SSR transform calls createInertiaApp without a page and renders later
    return !page && !render ? renderOnServer : renderOnServer(page!, render!)
  }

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
