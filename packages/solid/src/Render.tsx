import { dynamic, type JSX } from '@solidjs/web'
import { createMemo, For, Show, type Component } from 'solid-js'
import type { RenderNode } from './types'

type NodeProps = { node: () => RenderNode }
type MountedProps = Record<string, unknown>

const componentOf = (node: RenderNode) => node.component as Component<MountedProps>

/** A layout. It stays mounted while its component is the same function, and reads its props from the latest node. */
function Branch(props: NodeProps): JSX.Element {
  const Layout = dynamic(() => componentOf(props.node()))

  return (
    <Layout {...props.node().props}>
      <For each={props.node().children} keyed={false}>
        {(child) => <Render node={child} />}
      </For>
    </Layout>
  )
}

/** The page. A new key (a visit without `preserveState`) re-creates it. */
function Leaf(props: NodeProps): JSX.Element {
  const Page = dynamic(() => componentOf(props.node()))
  const identity = createMemo(() => ({ key: props.node().key }), { equals: (a, b) => a.key === b.key })

  return (
    <Show when={identity()} keyed>
      <Page {...props.node().props} />
    </Show>
  )
}

/** Renders one level of the tree: a layout around its children, or the page. */
export default function Render(props: NodeProps): JSX.Element {
  const isLeaf = createMemo(() => props.node().children.length === 0)

  return (
    <Show when={isLeaf()} fallback={<Branch node={props.node} />}>
      <Leaf node={props.node} />
    </Show>
  )
}
