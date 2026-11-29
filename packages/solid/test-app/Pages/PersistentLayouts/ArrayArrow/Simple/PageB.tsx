import { Link, usePage } from '@inertia-solid/solid'
import { createEffect } from 'solid-js'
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
      <span class="text">Simple Persistent Layout - Page B</span>
      <Link href="/persistent-layouts/array-arrow/simple/page-a">Page A</Link>
    </div>
  )
}

PageB.layout = [SiteLayout]

export default PageB
