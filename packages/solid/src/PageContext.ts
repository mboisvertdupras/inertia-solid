import type { Page } from '@inertiajs/core'
import { createContext } from 'solid-js'

/** The page store `App` creates. Without a default, `useContext` throws outside the app. */
export default createContext<Page>(undefined, { name: 'InertiaPageContext' })
