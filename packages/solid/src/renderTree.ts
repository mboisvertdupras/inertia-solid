import { isPropsObject, isPropsObjectOrCallback, normalizeLayouts, type Page } from '@inertiajs/core'
import { merge } from 'solid-js'
import type { LayoutResolver, RenderComponent, RenderNode, ResolvedComponent } from './types'

export function h(
  component: RenderComponent,
  props?: Record<string, unknown>,
  children?: RenderNode[],
  key?: number | null,
): RenderNode
export function h(component: RenderComponent, children?: RenderNode[], key?: number | null): RenderNode
export function h(
  component: RenderComponent,
  second?: Record<string, unknown> | RenderNode[],
  third?: RenderNode[] | number | null,
  fourth?: number | null,
): RenderNode {
  if (second === undefined || Array.isArray(second)) {
    return { component, props: {}, children: second ?? [], key: typeof third === 'number' ? third : null }
  }

  return { component, props: second, children: Array.isArray(third) ? third : [], key: fourth ?? null }
}

/** The layouts' props that `setLayoutProps` set: for every layout, and for the layout of that name. */
export type DynamicLayoutProps = {
  shared: Record<string, unknown>
  named: Record<string, Record<string, unknown>>
}

const isComponent = (value: unknown): value is RenderComponent => typeof value === 'function'

const isArrowFunction = (value: unknown): value is (...args: never[]) => unknown =>
  typeof value === 'function' && value.prototype === undefined

const isRenderFunction = (value: unknown): value is LayoutResolver => isArrowFunction(value) && value.length === 2

const isLayoutCallback = (value: unknown): value is (props: Page['props']) => unknown =>
  isArrowFunction(value) && value.length <= 1

/**
 * Describes what to render: each layout, outermost first, with the page as the innermost child.
 * Pure. The renderer keeps a level mounted while its component is the same function.
 * Layout props merge the page props, the layout's own, `setLayoutProps` for all layouts,
 * and `setLayoutProps` for the layout of that name, later ones winning.
 */
export function buildRenderTree(options: {
  component: ResolvedComponent
  page: Page
  key: number | null
  defaultLayout?: (name: string, page: Page) => unknown
  dynamicLayoutProps: DynamicLayoutProps
}): RenderNode {
  const { component, page, key, defaultLayout, dynamicLayoutProps } = options
  const child: RenderNode = { component, props: page.props, children: [], key }
  const layoutValue: unknown = component.layout

  if (isRenderFunction(layoutValue)) {
    return layoutValue(h, child)
  }

  let effectiveLayout: unknown
  let callbackProps: Record<string, unknown> | null = null

  if (isLayoutCallback(layoutValue)) {
    const result = layoutValue(page.props)

    if (isPropsObjectOrCallback(result, isComponent)) {
      effectiveLayout = defaultLayout?.(page.component, page)
      callbackProps = result as Record<string, unknown>
    } else {
      effectiveLayout = result
    }
  } else if (isPropsObject(layoutValue, isComponent)) {
    effectiveLayout = defaultLayout?.(page.component, page)
    callbackProps = layoutValue as Record<string, unknown>
  } else {
    effectiveLayout = layoutValue ?? defaultLayout?.(page.component, page)
  }

  if (!effectiveLayout) {
    return child
  }

  const isFromPage = !!layoutValue && !callbackProps

  if (isFromPage && isRenderFunction(effectiveLayout)) {
    return effectiveLayout(h, child)
  }

  let layouts = normalizeLayouts(effectiveLayout, isComponent, isFromPage ? isRenderFunction : undefined)

  if (callbackProps) {
    layouts = layouts.map((layout) => ({ ...layout, props: { ...layout.props, ...callbackProps } }))
  }

  return layouts.reduceRight<RenderNode>(
    (node, layout) => ({
      component: layout.component,
      props: merge(
        page.props,
        layout.props,
        dynamicLayoutProps.shared,
        layout.name ? (dynamicLayoutProps.named[layout.name] ?? {}) : {},
      ),
      children: [node],
      name: layout.name,
    }),
    child,
  )
}
