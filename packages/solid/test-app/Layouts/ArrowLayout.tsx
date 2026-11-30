import type { JSX } from '@solidjs/web'

export default (props: { children?: JSX.Element }) => (
  <div id="arrow-layout">
    <span>Arrow Layout</span>
    <div>{props.children}</div>
  </div>
)
