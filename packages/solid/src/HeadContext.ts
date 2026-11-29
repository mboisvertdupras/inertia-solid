import type { HeadManager } from '@inertiajs/core'
import { createContext } from 'solid-js'

/** Core's head manager, created by `App`. `Head` reads it to create its provider. */
export default createContext<HeadManager>(undefined, { name: 'InertiaHeadContext' })
