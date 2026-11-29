import { Link } from '@inertia-solid/solid'
import type { JSX } from '@solidjs/web'
import NestedLayout from '@/Layouts/NestedLayout'
import SiteLayout from '@/Layouts/SiteLayout'

const PageA = () => {
  return (
    <div>
      <span class="text">Nested Persistent Layout - Page A</span>
      <Link href="/persistent-layouts/render-function/nested/page-b">Page B</Link>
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
