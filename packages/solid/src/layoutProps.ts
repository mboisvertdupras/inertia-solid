import { createLayoutPropsStore, type LayoutProps, type NamedLayoutProps } from '@inertiajs/core'

/** What `setLayoutProps` writes. `App` subscribes to it. */
export const layoutPropsStore = createLayoutPropsStore()

/** Without a type argument the props are checked against the app's configured (named) layout props. */
type LayoutPropsUpdate<Custom> = [Custom] extends [never]
  ? [Partial<LayoutProps>] | { [Name in keyof NamedLayoutProps]: [Name, Partial<NamedLayoutProps[Name]>] }[keyof NamedLayoutProps]
  : [Partial<Custom>] | [string, Partial<Custom>]

/** Merges props into the default layout's, or into the named layout's when a name comes first. */
export function setLayoutProps<Custom = never>(...update: LayoutPropsUpdate<NoInfer<Custom>>): void {
  const [nameOrProps, props] = update as [string | Record<string, unknown>, Record<string, unknown>?]

  if (typeof nameOrProps === 'string') {
    layoutPropsStore.setFor(
      nameOrProps as keyof NamedLayoutProps,
      props as Partial<NamedLayoutProps[keyof NamedLayoutProps]>,
    )
  } else {
    layoutPropsStore.set(nameOrProps)
  }
}

export function resetLayoutProps(): void {
  layoutPropsStore.reset()
}
