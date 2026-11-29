import { Link, usePage } from '@inertia-solid/solid'
import { createEffect } from 'solid-js'
import type { JSX } from '@solidjs/web'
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
      <span class="text">Simple Persistent Layout - Page A</span>
      <Link href="/persistent-layouts/shorthand/simple/page-b">Page B</Link>
    </div>
  )
}

PageA.layout = (page: JSX.Element) => <SiteLayout>{page}</SiteLayout>

export default PageA
