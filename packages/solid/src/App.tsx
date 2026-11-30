import {
  createHeadManager,
  resolveServerHead,
  router,
  type HeadManagerOnUpdateCallback,
  type HeadManagerTitleCallback,
  type Page,
  type PageProps,
  type ServerHeadOption,
} from '@inertiajs/core'
import type { JSX } from '@solidjs/web'
import { createMemo, createSignal, createStore, flush, onSettled, untrack } from 'solid-js'
import HeadContext from './HeadContext'
import { layoutPropsStore, resetLayoutProps } from './layoutProps'
import PageContext from './PageContext'
import Render from './Render'
import { buildRenderTree, type DynamicLayoutProps } from './renderTree'
import type { ResolvedComponent } from './types'

export interface InertiaAppProps<SharedProps extends PageProps = PageProps> {
  initialPage: Page<SharedProps>
  initialComponent: ResolvedComponent
  resolveComponent: (name: string, page?: Page) => ResolvedComponent | Promise<ResolvedComponent>
  titleCallback?: HeadManagerTitleCallback
  onHeadUpdate?: HeadManagerOnUpdateCallback
  defaultLayout?: (name: string, page: Page) => unknown
  serverHead?: ServerHeadOption
}

const noLayoutProps: DynamicLayoutProps = { shared: {}, named: {} }

/** Writes `source`'s keys into `target`, deleting the ones it lacks. A value that is the same object leaves its readers alone. */
function assignKeys(target: object, source: object, skip?: string): void {
  for (const key of Object.keys(target)) {
    if (key !== skip && !Reflect.has(source, key)) {
      Reflect.deleteProperty(target, key)
    }
  }

  for (const key of Object.keys(source)) {
    if (key !== skip) {
      Reflect.set(target, key, Reflect.get(source, key))
    }
  }
}

export default function App<SharedProps extends PageProps = PageProps>(props: InertiaAppProps<SharedProps>): JSX.Element {
  const isServer = typeof window === 'undefined'

  const [page, setPage] = createStore<Page>({
    ...props.initialPage,
    props: { ...props.initialPage.props },
    flash: props.initialPage.flash ?? {},
  })
  const [current, setCurrent] = createSignal({ component: props.initialComponent, key: null as number | null })
  const [dynamicLayoutProps, setDynamicLayoutProps] = createSignal(isServer ? noLayoutProps : layoutPropsStore.get())

  const headManager = createHeadManager(
    isServer,
    // Core runs this inside Head's effect callbacks, where a tracked store read only warns
    (title) => untrack(() => (props.titleCallback ? props.titleCallback(title, page) : title)),
    props.onHeadUpdate ?? (() => {}),
    resolveServerHead(props.initialPage, props.serverHead),
  )

  const tree = createMemo(() =>
    buildRenderTree({
      component: current().component,
      page,
      key: current().key,
      defaultLayout: props.defaultLayout,
      dynamicLayoutProps: dynamicLayoutProps(),
    }),
  )

  if (!isServer) {
    let swaps = 0

    router.init<ResolvedComponent>({
      initialPage: props.initialPage,
      resolveComponent: props.resolveComponent,
      swapComponent: async ({ component, page: nextPage, preserveState }) => {
        if (!preserveState) {
          resetLayoutProps()
          // Core notifies subscribers in a microtask, so read the reset store now
          setDynamicLayoutProps(layoutPropsStore.get())
        }

        setPage((draft) => {
          assignKeys(draft.props, nextPage.props)
          assignKeys(draft, nextPage, 'props')
        })
        setCurrent((previous) => ({ component, key: preserveState ? previous.key : ++swaps }))
        flush()
        // The title callback reads the page store, so rerun it after the swap
        headManager.forceUpdate()
      },
      onFlash: (flash) => {
        setPage((draft) => {
          draft.flash = flash
        })
        flush()
      },
    })
  }

  // Called on the server too, where it never runs: it takes the same hydration id slot as on the client
  onSettled(() => {
    const syncServerHead = (event: { detail: { page: Page } }) => {
      headManager.updateServerHead(resolveServerHead(event.detail.page, props.serverHead))
    }

    const removeNavigateListener = router.on('navigate', syncServerHead)
    const removeClientVisitListener = router.on('clientVisit', syncServerHead)
    const unsubscribeLayoutProps = layoutPropsStore.subscribe(() => setDynamicLayoutProps(layoutPropsStore.get()))

    // A page can call setLayoutProps while it mounts, before this runs
    setDynamicLayoutProps(layoutPropsStore.get())

    return () => {
      removeNavigateListener()
      removeClientVisitListener()
      unsubscribeLayoutProps()
    }
  })

  return (
    <HeadContext value={headManager}>
      <PageContext value={page}>
        <Render node={tree} />
      </PageContext>
    </HeadContext>
  )
}
