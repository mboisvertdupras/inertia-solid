import type { JSX } from '@solidjs/web'
import { notImplemented } from './notImplemented'

export interface DeferredSlotProps {
  reloading: boolean
}

export interface DeferredProps {
  /** Plain children, or a render function receiving `{ reloading }`. */
  children: JSX.Element | ((slot: DeferredSlotProps) => JSX.Element)
  rescue?: JSX.Element | ((slot: DeferredSlotProps) => JSX.Element)
  fallback: JSX.Element | (() => JSX.Element)
  data: string | string[]
}

export default function Deferred(_props: DeferredProps): JSX.Element {
  return notImplemented('Deferred')
}
