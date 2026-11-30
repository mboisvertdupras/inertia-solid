import { createInertiaApp, type ResolvedComponent } from '@inertia-solid/solid'
import createServer from '@inertia-solid/solid/server'
import { renderToStream } from '@solidjs/web'
import Layout from './Layouts/Layout'

const pages = import.meta.glob<ResolvedComponent>('./Pages/**/*.tsx', { eager: true })

createServer((page) =>
  createInertiaApp({
    page,
    render: renderToStream,
    resolve: (name) => pages[`./Pages/${name}.tsx`],
    layout: () => Layout,
    setup: ({ App, props }) => <App {...props} />,
  }),
)
