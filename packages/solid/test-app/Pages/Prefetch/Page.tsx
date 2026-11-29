import type { RenderFunction, RenderNode } from '@inertia-solid/solid'
import Prefetch from '@/Layouts/Prefetch'

const Page = (props: { pageNumber: string; lastLoaded: number }) => {
  return (
    <div>
      <div>This is page {props.pageNumber}</div>
      <div>
        Last loaded at <span id="last-loaded">{props.lastLoaded}</span>
      </div>
    </div>
  )
}

Page.layout = (h: RenderFunction, page: RenderNode) => h(Prefetch, [page])

export default Page
