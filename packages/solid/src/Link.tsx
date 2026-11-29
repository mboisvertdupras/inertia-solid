import {
  isUrlMethodPair,
  mergeDataIntoQueryString,
  router,
  shouldIntercept,
  type LinkComponentBaseProps,
  type Method,
} from '@inertiajs/core'
import { dynamic, type JSX, type ValidComponent } from '@solidjs/web'
import { createMemo, omit } from 'solid-js'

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
 * A visit link. Forwards the visit options that need no state of their own. Prefetching, cache tags,
 * visit callbacks and the in-flight attribute come with slice 3b.
 */
export default function Link(props: InertiaLinkProps): JSX.Element {
  const method = createMemo(() =>
    isUrlMethodPair(props.href) ? props.href.method : ((props.method ?? 'get').toLowerCase() as Method),
  )
  const urlAndData = createMemo(() =>
    mergeDataIntoQueryString(
      method(),
      isUrlMethodPair(props.href) ? props.href.url : (props.href ?? ''),
      props.data ?? {},
      props.queryStringArrayFormat ?? 'brackets',
    ),
  )
  const tag = createMemo(() => {
    const as = props.as ?? 'a'

    if (typeof as !== 'string' || as.toLowerCase() !== 'a') {
      return as
    }

    return method() !== 'get' ? 'button' : 'a'
  })
  const Tag = dynamic(tag)

  const elementProps = createMemo(() => {
    const as = tag()

    if (as === 'button') {
      return { type: 'button' }
    }

    return as === 'a' || typeof as !== 'string' ? { href: urlAndData()[0] } : {}
  })

  const handleClick: JSX.EventHandler<HTMLElement, MouseEvent> = (event) => {
    props.onClick?.(event)

    if (shouldIntercept(event)) {
      event.preventDefault()

      router.visit(urlAndData()[0], {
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
        viewTransition: props.viewTransition ?? false,
      })
    }
  }

  return (
    <Tag {...omit(props, (key) => linkOnlyProps.has(key))} {...elementProps()} onClick={handleClick}>
      {props.children}
    </Tag>
  )
}
