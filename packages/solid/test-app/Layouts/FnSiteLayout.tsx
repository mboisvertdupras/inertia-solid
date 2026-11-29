import { createEffect, createUniqueId } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { usePage } from '@inertia-solid/solid'

export default function FnSiteLayout(props: { children?: JSX.Element }) {
  const createdAt = Date.now()
  const page = usePage()

  window._inertia_layout_id = createUniqueId()

  createEffect(
    () => page.props,
    (pageProps) => {
      window._inertia_site_layout_props = pageProps
    },
  )

  return (
    <div>
      <span>Site Layout</span>
      <span>{createdAt}</span>
      <div>{props.children}</div>
    </div>
  )
}
