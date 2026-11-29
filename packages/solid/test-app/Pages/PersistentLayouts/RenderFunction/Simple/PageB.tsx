import { Link } from '@inertia-solid/solid'
import type { JSX } from '@solidjs/web'
import SiteLayout from '@/Layouts/SiteLayout'

const PageB = () => {
  return (
    <div>
      <span class="text">Simple Persistent Layout - Page B</span>
      <Link href="/persistent-layouts/render-function/simple/page-a">Page A</Link>
    </div>
  )
}

PageB.layout = (page: JSX.Element) => <SiteLayout>{page}</SiteLayout>

export default PageB
