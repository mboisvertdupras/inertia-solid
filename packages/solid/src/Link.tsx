import {
  config,
  isUrlMethodPair,
  mergeDataIntoQueryString,
  resolveUrlMethodPairComponent,
  router,
  shouldIntercept,
  shouldNavigate,
  type ActiveVisit,
  type LinkComponentBaseProps,
  type LinkPrefetchOption,
  type Method,
  type PendingVisit,
  type VisitOptions,
} from '@inertiajs/core'
import { dynamic, type JSX, type ValidComponent } from '@solidjs/web'
import { createEffect, createMemo, createSignal, omit, onSettled } from 'solid-js'

interface BaseInertiaLinkProps extends LinkComponentBaseProps {
  /** Tag name or component to render instead of `a`. */
  as?: ValidComponent
  onClick?: JSX.EventHandler<HTMLElement, MouseEvent>
  ref?: (el: HTMLElement) => void
  children?: JSX.Element
}

type AnchorAttributes = JSX.AnchorHTMLAttributes<HTMLElement>

export type InertiaLinkProps = BaseInertiaLinkProps &
  Omit<AnchorAttributes, keyof BaseInertiaLinkProps> &
  Omit<JSX.ButtonHTMLAttributes<HTMLElement>, keyof AnchorAttributes | keyof BaseInertiaLinkProps>

/** Props of the link that must not reach the element. */
const linkOnlyProps = new Set<PropertyKey>([
  'as', 'href', 'data', 'method', 'component', 'replace', 'preserveScroll', 'preserveState', 'preserveUrl', 'only',
  'except', 'headers', 'queryStringArrayFormat', 'async', 'viewTransition', 'instant', 'pageProps', 'prefetch',
  'cacheFor', 'cacheTags', 'onClick', 'children', 'onCancelToken', 'onBefore', 'onStart', 'onProgress', 'onFinish',
  'onCancel', 'onSuccess', 'onError', 'onHttpException', 'onNetworkError', 'onFlash', 'onPrefetching', 'onPrefetched',
  'onBeforeUpdate',
])

/** The event that starts a prefetch. `hover` waits out a delay, `click` starts on press, and `null` never prefetches. */
type PrefetchTrigger = 'hover' | 'click' | null

type MouseHandler = JSX.EventHandler<HTMLElement, MouseEvent>
type KeyHandler = JSX.EventHandler<HTMLElement, KeyboardEvent>

const toModes = (prefetch: InertiaLinkProps['prefetch']): LinkPrefetchOption[] => {
  if (prefetch === true) {
    return ['hover']
  }

  if (!prefetch) {
    return []
  }

  return Array.isArray(prefetch) ? prefetch : [prefetch]
}

const toTrigger = (modes: LinkPrefetchOption[]): PrefetchTrigger =>
  modes.includes('hover') ? 'hover' : modes.includes('click') ? 'click' : null

/**
 * A visit link. It renders `a`, or `button` for a non-GET method, and intercepts plain clicks to visit through the
 * router. Props are read where they are used, so a prop that changes after mount takes effect on the next event.
 */
export default function Link(props: InertiaLinkProps): JSX.Element {
  const [visitsInFlight, setVisitsInFlight] = createSignal(0)
  let hoverTimer: number | undefined

  const request = createMemo(() => {
    const method = isUrlMethodPair(props.href) ? props.href.method : ((props.method ?? 'get').toLowerCase() as Method)
    const [url, data] = mergeDataIntoQueryString(
      method,
      isUrlMethodPair(props.href) ? props.href.url : (props.href ?? ''),
      props.data ?? {},
      props.queryStringArrayFormat ?? 'brackets',
    )

    return { method, url, data }
  })

  const tag = createMemo(() => {
    const as = props.as ?? 'a'

    if (typeof as === 'string' && as.toLowerCase() === 'a') {
      return request().method === 'get' ? 'a' : 'button'
    }

    return as
  })
  const Tag = dynamic(tag)
  const tagAttributes = createMemo(() => {
    const current = tag()

    if (current === 'button') {
      return { type: 'button' }
    }

    return current === 'a' || typeof current !== 'string' ? { href: request().url } : {}
  })

  const modes = createMemo(() => toModes(props.prefetch))
  const trigger = createMemo(() => toTrigger(modes()))
  const prefetchOnMount = createMemo(() => modes().includes('mount'))

  const pageComponent = () => {
    if (props.component) {
      return props.component
    }

    return props.instant && isUrlMethodPair(props.href) ? resolveUrlMethodPairComponent(props.href) : null
  }

  const baseOptions = (): VisitOptions => ({
    data: request().data,
    method: request().method,
    preserveScroll: props.preserveScroll ?? false,
    preserveState: props.preserveState ?? request().method !== 'get',
    preserveUrl: props.preserveUrl ?? false,
    replace: props.replace ?? false,
    only: props.only ?? [],
    except: props.except ?? [],
    headers: props.headers ?? {},
    async: props.async ?? false,
    component: pageComponent(),
    pageProps: props.pageProps ?? null,
  })

  const visit = () =>
    router.visit(request().url, {
      ...baseOptions(),
      viewTransition: props.viewTransition ?? false,
      onCancelToken: props.onCancelToken,
      onBefore: props.onBefore,
      onBeforeUpdate: props.onBeforeUpdate,
      onStart: (pending: PendingVisit) => {
        setVisitsInFlight((count) => count + 1)
        props.onStart?.(pending)
      },
      onProgress: props.onProgress,
      onFinish: (finished: ActiveVisit) => {
        setVisitsInFlight((count) => count - 1)
        props.onFinish?.(finished)
      },
      onCancel: props.onCancel,
      onSuccess: props.onSuccess,
      onError: props.onError,
      onHttpException: props.onHttpException,
      onNetworkError: props.onNetworkError,
      onFlash: props.onFlash,
    })

  // With only `click` to prefetch, the response is meant for the visit that follows, so it is not cached.
  const cacheFor = () => {
    if (props.cacheFor !== undefined) {
      return props.cacheFor
    }

    return modes().length === 1 && modes()[0] === 'click' ? 0 : config.get('prefetch.cacheFor')
  }

  const prefetch = () =>
    router.prefetch(
      request().url,
      { ...baseOptions(), onPrefetching: props.onPrefetching, onPrefetched: props.onPrefetched },
      { cacheFor: cacheFor(), cacheTags: props.cacheTags ?? [] },
    )

  const cancelHover = () => clearTimeout(hoverTimer)
  const startHover = () => {
    cancelHover()
    hoverTimer = window.setTimeout(prefetch, config.get('prefetch.hoverDelay'))
  }

  // A `click` link visits on release, so that the prefetch started on press has a head start.
  // Its click only has to be swallowed. Every other link visits on the click itself.
  const click: MouseHandler = (event) => {
    cancelHover()
    props.onClick?.(event)

    if (shouldIntercept(event)) {
      event.preventDefault()

      if (trigger() !== 'click') {
        visit()
      }
    }
  }
  const pressOrRelease =
    (act: () => void): MouseHandler =>
    (event) => {
      if (shouldIntercept(event)) {
        event.preventDefault()
        act()
      }
    }
  const keyPressOrRelease =
    (act: () => void): KeyHandler =>
    (event) => {
      if (shouldNavigate(event)) {
        event.preventDefault()
        act()
      }
    }
  const pressHandlers = {
    onMouseDown: pressOrRelease(prefetch),
    onKeyDown: keyPressOrRelease(prefetch),
  }
  const releaseHandlers = {
    onMouseUp: pressOrRelease(visit),
    onKeyUp: keyPressOrRelease(visit),
  }
  const hoverHandlers = { onMouseEnter: startHover, onMouseLeave: cancelHover }

  const visitTriggerHandlers = (kind: PrefetchTrigger) =>
    kind === 'click' ? { ...releaseHandlers, onClick: click } : { onClick: click }
  const prefetchTriggerHandlers = (kind: PrefetchTrigger) =>
    kind === 'hover' ? hoverHandlers : kind === 'click' ? pressHandlers : {}

  const handlers = createMemo(() => ({
    ...visitTriggerHandlers(trigger()),
    ...prefetchTriggerHandlers(trigger()),
  }))

  createEffect(prefetchOnMount, (onMount) => {
    if (onMount) {
      const timer = window.setTimeout(prefetch)

      return () => clearTimeout(timer)
    }
  })
  onSettled(() => cancelHover)

  return (
    <Tag
      {...omit(props, (key) => linkOnlyProps.has(key))}
      {...tagAttributes()}
      {...handlers()}
      data-loading={visitsInFlight() > 0 ? '' : undefined}
    >
      {props.children}
    </Tag>
  )
}
