import type { RenderFunction, RenderNode } from '@inertia-solid/solid'
import SWRLayout from '@/Layouts/SWR'

const SWR = (props: { pageNumber: string; lastLoaded: number }) => {
  return (
    <div>
      <div>This is page {props.pageNumber}</div>
      <div>
        Last loaded at <span id="last-loaded">{props.lastLoaded}</span>
      </div>
    </div>
  )
}

SWR.layout = (h: RenderFunction, page: RenderNode) => h(SWRLayout, [page])

export default SWR
