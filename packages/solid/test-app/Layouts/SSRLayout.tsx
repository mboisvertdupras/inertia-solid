import { merge } from 'solid-js'
import type { JSX } from '@solidjs/web'

export default function SSRLayout(rawProps: { title?: string; children?: JSX.Element }) {
  const props = merge({ title: 'Default Title' }, rawProps)

  return (
    <div class="ssr-layout">
      <h1 data-testid="layout-title">{props.title}</h1>
      {props.children}
    </div>
  )
}
