import type {
  CreateInertiaAppOptions,
  CreateInertiaAppOptionsForCSR,
  CreateInertiaAppOptionsForSSR,
  HeadManagerOnUpdateCallback,
  HeadManagerTitleCallback,
  InertiaAppSSRResponse,
  LayoutCallbackReturn,
  LiveAppOption,
  Page,
  PageProps,
  ServerHeadOption,
  SharedPageProps,
} from '@inertiajs/core'
import type { JSX, renderToString } from '@solidjs/web'
import type { Component } from 'solid-js'

/** A layout given as a render function, e.g. `Page.layout = (page) => <Site>{page}</Site>`. */
export type LayoutFunction = (page: JSX.Element) => JSX.Element

/** A layout component. It receives the page (or the next layout) as `props.children`. */
export type LayoutComponent = Component<{ children: JSX.Element }>

/** A function returning layout definitions, resolved from the shared page props. */
export type LayoutCallback = (props: SharedPageProps) => LayoutCallbackReturn<LayoutComponent>

/**
 * A page component. It receives the page props as one reactive props object, never to be destructured.
 * Persistent layouts hang off a static `layout` property: `Page.layout = SiteLayout`.
 */
export type ResolvedComponent = ((props: never) => JSX.Element) & {
  layout?: LayoutComponent | LayoutComponent[] | LayoutFunction | LayoutCallback | LayoutCallbackReturn<LayoutComponent>
}

/** Solid has no extra app-level config over core's. */
export type SolidInertiaAppConfig = Record<never, never>

export interface InertiaAppProps<SharedProps extends PageProps = PageProps> {
  /** Render-prop that receives the current page component and its props. */
  children?: (options: { Component: ResolvedComponent; props: PageProps }) => JSX.Element
  initialPage: Page<SharedProps>
  initialComponent?: ResolvedComponent
  resolveComponent?: (name: string, page?: Page) => ResolvedComponent | Promise<ResolvedComponent>
  titleCallback?: HeadManagerTitleCallback
  onHeadUpdate?: HeadManagerOnUpdateCallback
  defaultLayout?: (name: string, page: Page) => unknown
  serverHead?: ServerHeadOption
}

export type InertiaApp = Component<InertiaAppProps>

export type SetupOptions<ElementType, SharedProps extends PageProps> = {
  el: ElementType
  App: InertiaApp
  props: InertiaAppProps<SharedProps>
}

export type ComponentResolver = (
  name: string,
  page?: Page<SharedPageProps>,
) => ResolvedComponent | Promise<ResolvedComponent> | { default: ResolvedComponent }

/**
 * Wraps the app, e.g. in a context provider, on the client and the server. `app` is a thunk, because Solid
 * creates JSX eagerly: render it as `<Ctx value={v}>{app()}</Ctx>` so it is created inside the provider.
 */
export type SolidWithApp<SharedProps extends PageProps> = (
  app: () => JSX.Element,
  options: { ssr: boolean; page: Page<SharedProps> },
) => JSX.Element

export type InertiaAppOptionsForCSR<SharedProps extends PageProps> = CreateInertiaAppOptionsForCSR<
  SharedProps,
  ComponentResolver,
  SetupOptions<HTMLElement, SharedProps>,
  void,
  SolidInertiaAppConfig
> &
  LiveAppOption & { withApp?: never }

export type InertiaAppOptionsForSSR<SharedProps extends PageProps> = CreateInertiaAppOptionsForSSR<
  SharedProps,
  ComponentResolver,
  SetupOptions<null, SharedProps>,
  JSX.Element,
  SolidInertiaAppConfig
> & {
  render: typeof renderToString
  withApp?: never
  /** Live props only run in the browser; `never` keeps the options union destructurable. */
  live?: never
}

/** No `setup`: the vite plugin's `pages` shorthand and SSR transform supply the rest. */
export type InertiaAppOptionsAuto<SharedProps extends PageProps> = Omit<
  CreateInertiaAppOptions<
    ComponentResolver,
    SetupOptions<HTMLElement | null, SharedProps>,
    JSX.Element | void,
    SolidInertiaAppConfig
  >,
  'setup'
> &
  LiveAppOption & {
    page?: Page<SharedProps>
    render?: undefined
  } & (
    | { setup?: undefined; withApp?: SolidWithApp<SharedProps> }
    | { setup: (options: SetupOptions<HTMLElement | null, SharedProps>) => JSX.Element | void; withApp?: never }
  )

export type RenderFunction<SharedProps extends PageProps> = (
  page: Page<SharedProps>,
  render: typeof renderToString,
) => Promise<InertiaAppSSRResponse>
