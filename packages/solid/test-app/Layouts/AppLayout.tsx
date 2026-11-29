import { createUniqueId, merge, Show } from 'solid-js'
import type { JSX } from '@solidjs/web'

export default function AppLayout(rawProps: {
  title?: string
  showSidebar?: boolean
  theme?: string
  formatTitle?: (name: string) => string
  children?: JSX.Element
}) {
  const props = merge({ title: 'Default Title', showSidebar: true, theme: 'light' }, rawProps)

  window._inertia_app_layout_id = createUniqueId()

  return (
    <div data-theme={props.theme} class="app-layout">
      <header>
        <h1 class="app-title">{props.formatTitle ? props.formatTitle('User') : props.title}</h1>
      </header>
      <div class="app-content">
        <Show when={props.showSidebar}>
          <aside class="sidebar">
            <span>Sidebar</span>
          </aside>
        </Show>
        <main>{props.children}</main>
      </div>
    </div>
  )
}
