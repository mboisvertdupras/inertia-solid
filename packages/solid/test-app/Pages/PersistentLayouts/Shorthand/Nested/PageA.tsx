import { Link, usePage } from '@inertia-solid/solid'
import { createEffect } from 'solid-js'
import type { JSX } from '@solidjs/web'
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

PageA.layout = (page: JSX.Element) => {
  return (
    <SiteLayout>
      <NestedLayout>{page}</NestedLayout>
    </SiteLayout>
  )
}

export default PageA
