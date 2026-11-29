import type { Page, PageProps, SharedPageProps } from '@inertiajs/core'
import { useContext } from 'solid-js'
import PageContext from './PageContext'

/**
 * Returns the current page as a reactive, store-like object. Read `page.props.x` inside JSX,
 * a memo or an effect compute; never destructure it. Throws outside the Inertia app.
 */
export default function usePage<TPageProps extends PageProps = PageProps>(): Page<TPageProps & SharedPageProps> {
  return useContext(PageContext) as Page<TPageProps & SharedPageProps>
}
