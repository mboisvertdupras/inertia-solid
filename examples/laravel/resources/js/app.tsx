import { createInertiaApp, type ResolvedComponent } from '@inertia-solid/solid'
import '../css/app.css'
import Layout from './Layouts/Layout'

const pages = import.meta.glob<ResolvedComponent>('./Pages/**/*.tsx', { eager: true })

createInertiaApp({
  resolve: (name) => pages[`./Pages/${name}.tsx`],
  layout: () => Layout,
})
