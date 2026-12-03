// This component is used for checking the TypeScript implementation; there is no Playwright test depending on it.
import { Link, WhenVisible, type LayoutCallback, type ResolvedComponent } from '@inertia-solid/solid'
import type { JSX } from '@solidjs/web'

const DashboardLayout = (props: { section: string; children: JSX.Element }) => (
  <div data-section={props.section}>{props.children}</div>
)

export const callback: LayoutCallback = () => [DashboardLayout, { section: 'billing' }]

const TypeScriptComponents: ResolvedComponent = () => (
  <div>
    <Link as="button" method="post" href="/x" disabled>
      Disabled
    </Link>

    <WhenVisible data="items">
      <div>Items</div>
    </WhenVisible>
  </div>
)

TypeScriptComponents.layout = [DashboardLayout, { section: 'billing' }]

export default TypeScriptComponents
