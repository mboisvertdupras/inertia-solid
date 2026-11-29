import type { JSX } from '@solidjs/web'
import { notImplemented } from './notImplemented'

export type InertiaHeadProps = {
  title?: string
  children?: JSX.Element
}

export default function Head(_props: InertiaHeadProps): JSX.Element {
  return notImplemented('Head')
}
