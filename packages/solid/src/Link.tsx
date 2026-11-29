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

export type InertiaLinkProps = BaseInertiaLinkProps &
  Omit<JSX.AnchorHTMLAttributes<HTMLElement>, keyof BaseInertiaLinkProps>

/** Props of the link that must not reach the element. */
const linkOnlyProps = new Set<PropertyKey>([
  'as', 'href', 'data', 'method', 'component', 'replace', 'preserveScroll', 'preserveState', 'preserveUrl', 'only',
  'except', 'headers', 'queryStringArrayFormat', 'async', 'viewTransition', 'instant', 'pageProps', 'prefetch',
  'cacheFor', 'cacheTags', 'onClick', 'children', 'onCancelToken', 'onBefore', 'onStart', 'onProgress', 'onFinish',
  'onCancel', 'onSuccess', 'onError', 'onHttpException', 'onNetworkError', 'onFlash', 'onPrefetching', 'onPrefetched',
])

/**
 * A visit link. It renders `a`, or `button` for a non-GET method, and intercepts plain clicks to visit through the
 * router. Every prop is read lazily, so a prop that changes after mount takes effect on the next event.
 */
export default function Link(props: InertiaLinkProps): JSX.Element {
  const [inFlight, setInFlight] = createSignal(0)
  let hoverTimeout: number | undefined

  const method = createMemo(() =>
    isUrlMethodPair(props.href) ? props.href.method : ((props.method ?? 'get').toLowerCase() as Method),
  )
  const resolvedComponent = createMemo(() => {
    if (props.component) {
      return props.component
    }

    return props.instant && isUrlMethodPair(props.href) ? resolveUrlMethodPairComponent(props.href) : null
  })
  const tag = createMemo(() => {
    const as = props.as ?? 'a'

    if (typeof as !== 'string' || as.toLowerCase() !== 'a') {
      return as
    }

    return method() !== 'get' ? 'button' : 'a'
  })
  const Tag = dynamic(tag)
  const urlAndData = createMemo(() =>
    mergeDataIntoQueryString(
      method(),
      isUrlMethodPair(props.href) ? props.href.url : (props.href ?? ''),
      props.data ?? {},
      props.queryStringArrayFormat ?? 'brackets',
    ),
  )

  const baseParams = createMemo<VisitOptions>(() => ({
    data: urlAndData()[1],
    method: method(),
    preserveScroll: props.preserveScroll ?? false,
    preserveState: props.preserveState ?? method() !== 'get',
    preserveUrl: props.preserveUrl ?? false,
    replace: props.replace ?? false,
    only: props.only ?? [],
    except: props.except ?? [],
    headers: props.headers ?? {},
    async: props.async ?? false,
    component: resolvedComponent(),
    pageProps: props.pageProps ?? null,
  }))
  const visitParams = createMemo<VisitOptions>(() => ({
    ...baseParams(),
    viewTransition: props.viewTransition ?? false,
    onCancelToken: props.onCancelToken,
    onBefore: props.onBefore,
    onStart(visit: PendingVisit) {
      setInFlight((count) => count + 1)
      props.onStart?.(visit)
    },
    onProgress: props.onProgress,
    onFinish(visit: ActiveVisit) {
      setInFlight((count) => count - 1)
      props.onFinish?.(visit)
    },
    onCancel: props.onCancel,
    onSuccess: props.onSuccess,
    onError: props.onError,
    onHttpException: props.onHttpException,
    onNetworkError: props.onNetworkError,
    onFlash: props.onFlash,
  }))

  const prefetchModes = createMemo<LinkPrefetchOption[]>(() => {
    const prefetch = props.prefetch ?? false

    if (prefetch === true) {
      return ['hover']
    }

    if (prefetch === false) {
      return []
    }

    return Array.isArray(prefetch) ? prefetch : [prefetch]
  })
  const cacheFor = createMemo(() => {
    const given = props.cacheFor ?? 0

    if (given !== 0) {
      return given
    }

    // A click-only prefetch serves the next request and is not kept around.
    const modes = prefetchModes()

    return modes.length === 1 && modes[0] === 'click' ? 0 : config.get('prefetch.cacheFor')
  })
  const prefetchNow = () =>
    router.prefetch(
      urlAndData()[0],
      { ...baseParams(), onPrefetching: props.onPrefetching, onPrefetched: props.onPrefetched },
      { cacheFor: cacheFor(), cacheTags: props.cacheTags ?? [] },
    )
  const visitNow = () => router.visit(urlAndData()[0], visitParams())

  const handleClick: JSX.EventHandler<HTMLElement, MouseEvent> = (event) => {
    props.onClick?.(event)

    if (shouldIntercept(event)) {
      event.preventDefault()
      visitNow()
    }
  }

  const eventsByMode: Record<'regular' | 'hover' | 'click', JSX.HTMLAttributes<HTMLElement>> = {
    regular: { onClick: handleClick },
    hover: {
      onMouseEnter: () => {
        hoverTimeout = window.setTimeout(prefetchNow, config.get('prefetch.hoverDelay'))
      },
      onMouseLeave: () => clearTimeout(hoverTimeout),
      onClick: (event) => {
        clearTimeout(hoverTimeout)
        handleClick(event)
      },
    },
    // The visit waits for mouseup or keyup, so the prefetch started on mousedown or keydown has a head start.
    click: {
      onMouseDown: (event) => {
        if (shouldIntercept(event)) {
          event.preventDefault()
          prefetchNow()
        }
      },
      onKeyDown: (event) => {
        if (shouldNavigate(event)) {
          event.preventDefault()
          prefetchNow()
        }
      },
      onMouseUp: (event) => {
        if (shouldIntercept(event)) {
          event.preventDefault()
          visitNow()
        }
      },
      onKeyUp: (event) => {
        if (shouldNavigate(event)) {
          event.preventDefault()
          visitNow()
        }
      },
      onClick: (event) => {
        props.onClick?.(event)

        if (shouldIntercept(event)) {
          event.preventDefault()
        }
      },
    },
  }
  const events = createMemo(() => {
    const modes = prefetchModes()

    return eventsByMode[modes.includes('hover') ? 'hover' : modes.includes('click') ? 'click' : 'regular']
  })

  const elementProps = createMemo(() => {
    const as = tag()

    if (as === 'button') {
      return { type: 'button' }
    }

    return as === 'a' || typeof as !== 'string' ? { href: urlAndData()[0] } : {}
  })

  const prefetchOnMount = createMemo(() => prefetchModes().includes('mount'))

  createEffect(
    prefetchOnMount,
    (prefetchOnMount) => {
      if (prefetchOnMount) {
        const timeout = window.setTimeout(prefetchNow)

        return () => clearTimeout(timeout)
      }
    },
  )
  onSettled(() => () => clearTimeout(hoverTimeout))

  return (
    <Tag
      {...omit(props, (key) => linkOnlyProps.has(key))}
      {...elementProps()}
      {...events()}
      data-loading={inFlight() > 0 ? '' : undefined}
    >
      {props.children}
    </Tag>
  )
}
