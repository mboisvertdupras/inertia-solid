import { insert, resolveSSRNode, type JSX } from '@solidjs/web'
import { escape } from 'es-toolkit/compat'
import { createEffect, createRoot, createSignal, onSettled, useContext } from 'solid-js'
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
const hydrationMarker = /<!--(?:\$|\/|!\$)-->/g

/** Rewrites an element the server rendered: drops its hydration key, and turns `head-key` into `data-inertia`. */
function serverTag(html: string): string {
  const tag = html.replace(hydrationMarker, '')
  const opening = openingTag.exec(tag)

  if (!opening) {
    return tag
  }

  let headKey = ''
  const attributes = opening[2]!.replace(/\s+(_hk|head-key)(?:=(?:"([^"]*)"|'([^']*)'|[^\s>]+))?/g, (_match: string, name: string, double?: string, single?: string) => {
    if (name === 'head-key') {
      headKey = double ?? single ?? ''
    }

    return ''
  })

  return `<${opening[1]}${attributes} data-inertia="${headKey}">${tag.slice(opening[0].length)}`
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
  const elements = markup.filter(Boolean).map(serverTag)

  if (props.title && !elements.some((tag) => tag.startsWith('<title'))) {
    elements.push(titleTag(props.title))
  }

  return elements
}

export default function Head(props: InertiaHeadProps): JSX.Element {
  const provider = useContext(HeadContext).createProvider()

  if (typeof window === 'undefined') {
    provider.update(serializeOnServer(props))
  }

  // Children are built after hydration, so they claim nothing from the server markup. The server calls
  // onSettled too, where it never runs, to take the same hydration id slot as the client.
  onSettled(() =>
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
        provider.disconnect()
        dispose()
      }
    }),
  )

  return null
}
