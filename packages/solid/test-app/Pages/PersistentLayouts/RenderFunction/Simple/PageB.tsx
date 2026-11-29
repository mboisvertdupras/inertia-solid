import { Link, type RenderFunction, type RenderNode } from '@inertia-solid/solid'
import SiteLayout from '@/Layouts/SiteLayout'

const PageB = () => {
  return (
    <div>
      <span class="text">Simple Persistent Layout - Page B</span>
      <Link href="/persistent-layouts/render-function/simple/page-a">Page A</Link>
    </div>
  )
}

PageB.layout = (h: RenderFunction, page: RenderNode) => h(SiteLayout, [page])

export default PageB
