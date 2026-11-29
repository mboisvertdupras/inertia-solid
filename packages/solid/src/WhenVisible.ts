import type { ReloadOptions } from '@inertiajs/core'
import type { JSX } from '@solidjs/web'
import { notImplemented } from './notImplemented'

export interface WhenVisibleSlotProps {
  fetching: boolean
}

export interface WhenVisibleProps {
  children: JSX.Element | ((slot: WhenVisibleSlotProps) => JSX.Element)
  fallback: JSX.Element | (() => JSX.Element)
  data?: string | string[]
  params?: ReloadOptions
  buffer?: number
  as?: string
  always?: boolean
}

export default function WhenVisible(_props: WhenVisibleProps): JSX.Element {
  return notImplemented('WhenVisible')
}
