import type { LayoutProps, NamedLayoutProps } from '@inertiajs/core'
import { notImplemented } from './notImplemented'

/** Without a type argument the props are checked against the app's configured (named) layout props. */
type LayoutPropsUpdate<Custom> = [Custom] extends [never]
  ? [Partial<LayoutProps>] | { [Name in keyof NamedLayoutProps]: [Name, Partial<NamedLayoutProps[Name]>] }[keyof NamedLayoutProps]
  : [Partial<Custom>] | [string, Partial<Custom>]

/** Merges props into the default layout's, or into the named layout's when a name comes first. */
export function setLayoutProps<Custom = never>(..._update: LayoutPropsUpdate<NoInfer<Custom>>): void {
  return notImplemented('setLayoutProps')
}

export function resetLayoutProps(): void {
  return notImplemented('resetLayoutProps')
}
