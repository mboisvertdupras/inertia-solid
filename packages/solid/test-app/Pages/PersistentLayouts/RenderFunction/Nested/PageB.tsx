import { Link } from '@inertia-solid/solid'
import type { JSX } from '@solidjs/web'
import NestedLayout from '@/Layouts/NestedLayout'
import SiteLayout from '@/Layouts/SiteLayout'

const PageB = () => {
  return (
    <div>
      <span class="text">Nested Persistent Layout - Page B</span>
      <Link href="/persistent-layouts/render-function/nested/page-a">Page A</Link>
    </div>
  )
}

PageB.layout = (page: JSX.Element) => {
  return (
    <SiteLayout>
      <NestedLayout>{page}</NestedLayout>
    </SiteLayout>
  )
}

export default PageB
