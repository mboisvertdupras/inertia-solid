import { Link, usePage, type RenderFunction, type RenderNode } from '@inertia-solid/solid'
import { createEffect } from 'solid-js'
import NestedLayout from '@/Layouts/NestedLayout'
import SiteLayout from '@/Layouts/SiteLayout'

const PageB = () => {
  const page = usePage()

  createEffect(
    () => page.props,
    (pageProps) => {
      window._inertia_page_props = pageProps
    },
  )

  return (
    <div>
      <span class="text">Nested Persistent Layout - Page B</span>
      <Link href="/persistent-layouts/shorthand/nested/page-a">Page A</Link>
    </div>
  )
}

PageB.layout = (h: RenderFunction, page: RenderNode) => h(SiteLayout, [h(NestedLayout, [page])])

export default PageB
