import { Link, type RenderFunction, type RenderNode } from '@inertia-solid/solid'
import PageLayout from '@/Layouts/PageLayout'

const WithOwnLayout = () => {
  return (
    <div>
      <span id="text">DefaultLayout/WithOwnLayout</span>
      <Link href="/default-layout">Back to Index</Link>
    </div>
  )
}

WithOwnLayout.layout = (h: RenderFunction, page: RenderNode) => h(PageLayout, [page])

export default WithOwnLayout
