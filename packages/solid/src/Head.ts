import { insert, resolveSSRNode, type JSX } from '@solidjs/web'
import { escape } from 'es-toolkit/compat'
import {
  createEffect,
  createRoot,
  createSignal,
  getOwner,
  isHydrating,
  onCleanup,
  onSettled,
  runWithOwner,
  useContext,
} from 'solid-js'
import HeadContext from './HeadContext'

export type InertiaHeadProps = {
  title?: string
  children?: JSX.Element
}

const titleTag = (title: string) => `<title data-inertia="">${escape(title)}</title>`

/** Each element child as the tag string core's head manager diffs, keyed by `head-key`. */
function serialize(container: Element, title: string | undefined): string[] {
  const elements = Array.from(container.children, (child) => {
    const tag = child.cloneNode(true) as Element
    tag.setAttribute('data-inertia', tag.getAttribute('head-key') ?? '')
    tag.removeAttribute('head-key')
    return tag.outerHTML
  })

  if (title && !elements.some((tag) => tag.startsWith('<title'))) {
    elements.push(titleTag(title))
  }

  return elements
}

const flatten = (node: unknown): unknown[] => (Array.isArray(node) ? node.flatMap(flatten) : [node])

const openingTag = /^<([a-z][^\s/>]*)((?:\s+[^\s=>/]+(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>/i
const attribute = /\s+([^\s=>/]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g
const hydrationMarker = /<!--(?:\$|\/|!\$)-->/g

/**
 * Splits markup the server rendered into its top-level elements, a void tag or `<tag …>…</tag>` as head content is
 * flat. Each one loses its hydration key, and its `head-key` becomes `data-inertia`.
 */
function serverTags(html: string): string[] {
  const tags: string[] = []
  let rest = html.replace(hydrationMarker, '').trim()

  while (rest) {
    const opening = openingTag.exec(rest)

    if (!opening) {
      tags.push(rest)
      break
    }

    const closing = `</${opening[1]}>`
    const end = rest.indexOf(closing, opening[0].length)
    const length = end === -1 ? opening[0].length : end + closing.length
    let headKey = ''
    let attributes = ''

    for (const [whole, name, double, single, bare] of opening[2]!.matchAll(attribute)) {
      if (name === 'head-key') {
        headKey = double ?? single ?? bare ?? ''
      } else if (name !== '_hk') {
        attributes += whole
      }
    }

    tags.push(`<${opening[1]}${attributes} data-inertia="${headKey}">${rest.slice(opening[0].length, length)}`)
    rest = rest.slice(length).trimStart()
  }

  return tags
}

/** The server cannot read a DOM, so it resolves the children to markup and the title to a tag. */
function serializeOnServer(props: InertiaHeadProps): string[] {
  // A root with its own id keeps the children's hydration keys out of the page's id sequence
  const markup = createRoot(
    (dispose) => {
      const nodes = flatten(props.children).map((node) => resolveSSRNode(node).t.join(''))
      dispose()

      return nodes
    },
    { id: 'inertia-head' },
  )
  const elements = markup.flatMap(serverTags)

  if (props.title && !elements.some((tag) => tag.startsWith('<title'))) {
    elements.push(titleTag(props.title))
  }

  return elements
}

export default function Head(props: InertiaHeadProps): JSX.Element {
  const provider = useContext(HeadContext).createProvider()

  if (typeof window === 'undefined') {
    provider.update(serializeOnServer(props))
  } else {
    onCleanup(provider.disconnect)
  }

  // The children render into a detached element once Head settles. A settle inside the root hydration pass mounts
  // in a microtask, after hydrate() returns, as the server rendered no children under Head's path for their
  // templates to claim. Waiting for the whole hydration phase would let core's head manager remove the server's
  // head tags while Loading boundaries resolve. Owner-backed
  // onSettled forbids child owners, so the root is created under Head's owner. The server calls onSettled too,
  // where it never runs, to take the same hydration id slot as the client.
  const owner = getOwner()

  const mountClient = () =>
    runWithOwner(owner, () =>
      createRoot((dispose) => {
        const container = document.createElement('div')
        const [revision, setRevision] = createSignal(0)

        insert(container, () => props.children)

        const observer = new MutationObserver(() => setRevision((value) => value + 1))
        observer.observe(container, { childList: true, attributes: true, characterData: true, subtree: true })

        createEffect(
          () => {
            revision()
            return serialize(container, props.title)
          },
          (elements) => {
            provider.update(elements)
          },
        )

        return () => {
          observer.disconnect()
          dispose()
        }
      }),
    )

  onSettled(() => {
    let cleanup: (() => void) | undefined
    let disposed = false
    const mount = () => {
      if (!disposed) cleanup = mountClient()
    }

    if (isHydrating()) {
      queueMicrotask(mount)
    } else {
      mount()
    }

    return () => {
      disposed = true
      cleanup?.()
    }
  })

  return null
}
