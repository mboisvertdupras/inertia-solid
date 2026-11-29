import type { LayoutCallbackReturn, SharedPageProps } from '@inertiajs/core'
import type { JSX } from '@solidjs/web'
import type { Component } from 'solid-js'

/** Any component. A layout takes `children`; a page takes its props. */
export type RenderComponent = Component<never>

/** One level of the page tree: a layout with the next level as its child, or the page as the leaf. */
export type RenderNode = {
  component: RenderComponent
  props: Record<string, unknown>
  children: RenderNode[]
  /** Only the leaf, the page, uses it. A new key re-creates the page. */
  key?: number | null
  name?: string
}

/** The `h` that a render-function layout receives: `(h, page) => h(Layout, [page])`. */
export type RenderFunction = {
  (component: RenderComponent, props?: Record<string, unknown>, children?: RenderNode[], key?: number | null): RenderNode
  (component: RenderComponent, children?: RenderNode[], key?: number | null): RenderNode
}

type Layout = Component<{ children: JSX.Element }>

/** Picks persistent layouts from the shared page props. */
export type LayoutCallback = (props: SharedPageProps) => LayoutCallbackReturn<Layout>

/** `(h, page) => h(Layout, [page])`. Nest with `h(Outer, [h(Inner, [page])])`. */
export type LayoutResolver = (h: RenderFunction, page: RenderNode) => RenderNode

/** A page component. Its static `layout` is a layout, a list or map of them, a callback, or `(h, page) => h(Layout, [page])`. */
export type ResolvedComponent = Component<never> & {
  layout?: LayoutCallbackReturn<Layout> | LayoutCallback | LayoutResolver
}
