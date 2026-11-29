import type { JSX } from '@solidjs/web'

export type InertiaHeadProps = {
  title?: string
  children?: JSX.Element
}

/** Renders nothing until slice 3d, which adds the head manager's provider. */
export default function Head(_props: InertiaHeadProps): JSX.Element {
  return null
}
