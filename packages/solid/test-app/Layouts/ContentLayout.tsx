import { createUniqueId, merge } from 'solid-js'
import type { JSX } from '@solidjs/web'

export default function ContentLayout(rawProps: { padding?: string; maxWidth?: string; children?: JSX.Element }) {
  const props = merge({ padding: 'md', maxWidth: 'lg' }, rawProps)

  window._inertia_content_layout_id = createUniqueId()

  return (
    <div class="content-layout" data-padding={props.padding} data-max-width={props.maxWidth}>
      <div class="content-wrapper">{props.children}</div>
    </div>
  )
}
