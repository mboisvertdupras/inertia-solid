import { createInertiaApp, type ResolvedComponent } from '@inertia-solid/solid'
import createServer from '@inertia-solid/solid/server'
import { renderToStream } from '@solidjs/web'

createServer((page) =>
  createInertiaApp({
    page,
    render: renderToStream,
    serverHead: (page) => page.props.head as string[],
    resolve: (name) => {
      const pages = import.meta.glob<ResolvedComponent>('./Pages/SSR/**/*.tsx', { eager: true })
      return pages[`./Pages/${name}.tsx`]
    },
    setup: ({ App, props }) => <App {...props} />,
    ...(page.url.includes('withTitleCallback') && {
      title: (title, page) => [title, page.props.titleSuffix].filter(Boolean).join(' | '),
    }),
  }),
)
