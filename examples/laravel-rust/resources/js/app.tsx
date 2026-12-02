import { createInertiaApp, type ResolvedComponent } from '@inertia-solid/solid'
import Layout from './layouts/Layout'

const pages = import.meta.glob<ResolvedComponent>('./pages/**/*.tsx', { eager: true })

createInertiaApp({
  resolve: (name) => pages[`./pages/${name}.tsx`],
  layout: () => Layout,
})
