import type {
  InfiniteScrollActionSlotProps,
  InfiniteScrollComponentBaseProps,
  InfiniteScrollRef,
  InfiniteScrollSlotProps,
  ReloadOptions,
} from '@inertiajs/core'
import type { JSX } from '@solidjs/web'
import { notImplemented } from './notImplemented'

/** A CSS selector, or a getter for an element captured through a `ref` callback (read lazily, after mount). */
export type InfiniteScrollElement = string | (() => HTMLElement | null | undefined)

export interface InfiniteScrollProps
  extends InfiniteScrollComponentBaseProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof InfiniteScrollComponentBaseProps | 'children' | 'ref'> {
  children?: JSX.Element | ((slot: InfiniteScrollSlotProps) => JSX.Element)
  startElement?: InfiniteScrollElement
  endElement?: InfiniteScrollElement
  itemsElement?: InfiniteScrollElement
  previous?: JSX.Element | ((slot: InfiniteScrollActionSlotProps) => JSX.Element)
  next?: JSX.Element | ((slot: InfiniteScrollActionSlotProps) => JSX.Element)
  loading?: JSX.Element | ((slot: InfiniteScrollActionSlotProps) => JSX.Element)
  params?: ReloadOptions
  ref?: (ref: InfiniteScrollRef) => void
}

export default function InfiniteScroll(_props: InfiniteScrollProps): JSX.Element {
  return notImplemented('InfiniteScroll')
}
