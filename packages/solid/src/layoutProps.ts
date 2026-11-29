import type { LayoutProps, NamedLayoutProps } from '@inertiajs/core'
import { notImplemented } from './notImplemented'

export function setLayoutProps(props: Partial<LayoutProps>): void
export function setLayoutProps<K extends keyof NamedLayoutProps>(name: K, props: Partial<NamedLayoutProps[K]>): void
export function setLayoutProps<T = never>(props: Partial<NoInfer<T>>): void
export function setLayoutProps<T = never>(name: string, props: Partial<NoInfer<T>>): void
export function setLayoutProps(): never {
  return notImplemented('setLayoutProps')
}

export function resetLayoutProps(): void {
  return notImplemented('resetLayoutProps')
}
