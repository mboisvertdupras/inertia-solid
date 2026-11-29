import { Link, type RenderFunction, type RenderNode } from '@inertia-solid/solid'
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

PageA.layout = (h: RenderFunction, page: RenderNode) => h(SiteLayout, [h(NestedLayout, [page])])

export default PageA
