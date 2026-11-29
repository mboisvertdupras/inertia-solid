import { Link, usePage, type RenderFunction, type RenderNode } from '@inertia-solid/solid'
import { createEffect } from 'solid-js'
import NestedLayout from '@/Layouts/NestedLayout'
import SiteLayout from '@/Layouts/SiteLayout'

const PageA = () => {
  const page = usePage()

  createEffect(
    () => page.props,
    (pageProps) => {
      window._inertia_page_props = pageProps
    },
  )

  return (
    <div>
      <span class="text">Nested Persistent Layout - Page A</span>
      <Link href="/persistent-layouts/shorthand/nested/page-b">Page B</Link>
    </div>
  )
}

PageA.layout = (h: RenderFunction, page: RenderNode) => h(SiteLayout, [h(NestedLayout, [page])])

export default PageA
