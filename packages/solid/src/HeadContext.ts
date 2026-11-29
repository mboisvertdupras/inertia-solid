import type { HeadManager } from '@inertiajs/core'
import { createContext } from 'solid-js'

/** Core's head manager, created by `App`. `Head` (slice 3d) reads it. */
export default createContext<HeadManager>(undefined, { name: 'InertiaHeadContext' })
