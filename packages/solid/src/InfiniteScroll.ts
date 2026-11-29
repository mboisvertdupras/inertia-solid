import type {
  InfiniteScrollActionSlotProps,
  InfiniteScrollComponentBaseProps,
  InfiniteScrollRef,
  InfiniteScrollSlotProps,
} from '@inertiajs/core'
import type { JSX } from '@solidjs/web'
import { notImplemented } from './notImplemented'

/** A CSS selector, or a getter for an element captured through a `ref` callback (read lazily, after mount). */
export type InfiniteScrollElement = string | (() => HTMLElement | null | undefined)

type Slot<P> = JSX.Element | ((slot: P) => JSX.Element)

export interface InfiniteScrollProps
  extends InfiniteScrollComponentBaseProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof InfiniteScrollComponentBaseProps | 'children' | 'ref'> {
  children?: Slot<InfiniteScrollSlotProps>
  startElement?: InfiniteScrollElement
  endElement?: InfiniteScrollElement
  itemsElement?: InfiniteScrollElement
  previous?: Slot<InfiniteScrollActionSlotProps>
  next?: Slot<InfiniteScrollActionSlotProps>
  loading?: Slot<InfiniteScrollActionSlotProps>
  ref?: (ref: InfiniteScrollRef) => void
}

export default function InfiniteScroll(_props: InfiniteScrollProps): JSX.Element {
  return notImplemented('InfiniteScroll')
}
