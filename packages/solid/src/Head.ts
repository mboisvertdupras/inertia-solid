import { insert, type JSX } from '@solidjs/web'
import { escape } from 'es-toolkit/compat'
import { createEffect, createSignal, onCleanup, useContext } from 'solid-js'
import HeadContext from './HeadContext'

export type InertiaHeadProps = {
  title?: string
  children?: JSX.Element
}

/** Each element child as the tag string core's head manager diffs, keyed by `head-key`. */
function serialize(container: Element, title: string | undefined): string[] {
  const elements = Array.from(container.children, (child) => {
    const tag = child.cloneNode(true) as Element
    tag.setAttribute('data-inertia', tag.getAttribute('head-key') ?? '')
    tag.removeAttribute('head-key')
    return tag.outerHTML
  })

  if (title && !elements.some((tag) => tag.startsWith('<title'))) {
    elements.push(`<title data-inertia="">${escape(title)}</title>`)
  }

  return elements
}

export default function Head(props: InertiaHeadProps): JSX.Element {
  if (typeof window === 'undefined') {
    return null
  }

  const provider = useContext(HeadContext).createProvider()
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

  onCleanup(() => {
    observer.disconnect()
    provider.disconnect()
  })

  return null
}
