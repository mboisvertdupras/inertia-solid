import type { JSX } from '@solidjs/web'
import { notImplemented } from './notImplemented'

export interface WhenMountedProps {
  children: JSX.Element | (() => JSX.Element)
  fallback?: JSX.Element | (() => JSX.Element)
}

export default function WhenMounted(_props: WhenMountedProps): JSX.Element {
  return notImplemented('WhenMounted')
}
