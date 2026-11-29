import { Link, usePage } from '@inertia-solid/solid'
import { createEffect } from 'solid-js'
import FnSiteLayout from '@/Layouts/FnSiteLayout'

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
      <Link href="/persistent-layouts/function-declaration/simple/page-b">Page B</Link>
    </div>
  )
}

PageA.layout = FnSiteLayout

export default PageA
