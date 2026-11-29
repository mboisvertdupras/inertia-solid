import { Link } from '@inertia-solid/solid'
import type { JSX } from '@solidjs/web'
import SiteLayout from '@/Layouts/SiteLayout'

const PageA = () => {
  return (
    <div>
      <span class="text">Simple Persistent Layout - Page A</span>
      <Link href="/persistent-layouts/render-function/simple/page-b">Page B</Link>
    </div>
  )
}

PageA.layout = (page: JSX.Element) => <SiteLayout>{page}</SiteLayout>

export default PageA
