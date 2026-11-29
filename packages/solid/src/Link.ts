import type { LinkComponentBaseProps } from '@inertiajs/core'
import type { JSX, ValidComponent } from '@solidjs/web'
import { notImplemented } from './notImplemented'

interface BaseInertiaLinkProps extends LinkComponentBaseProps {
  /** Tag name or component to render instead of `a`. */
  as?: ValidComponent
  onClick?: JSX.EventHandlerUnion<HTMLElement, MouseEvent>
  ref?: (el: HTMLElement) => void
  children?: JSX.Element
}

export type InertiaLinkProps = BaseInertiaLinkProps &
  Omit<JSX.AnchorHTMLAttributes<HTMLElement>, keyof BaseInertiaLinkProps>

export default function Link(_props: InertiaLinkProps): JSX.Element {
  return notImplemented('Link')
}
