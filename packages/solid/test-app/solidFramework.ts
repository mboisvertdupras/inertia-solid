import type { FrameworkConfig } from '@inertiajs/vite'

/**
 * Teaches @inertiajs/vite about the Solid adapter, which the plugin does not ship a config for:
 * `pages: './VitePages'` becomes an `import.meta.glob` resolver, and a bare `createInertiaApp(...)`
 * in an SSR entry gets wrapped with the server bootstrap.
 */
export const solidFramework: FrameworkConfig = {
  package: '@inertia-solid/solid',
  extensions: ['.tsx', '.jsx'],
  extractDefault: true,
  ssr: (configureCall, options) => `
import createServer from '@inertia-solid/solid/server'
import { renderToString } from '@solidjs/web'

const renderPromise = ${configureCall}

renderPromise.catch((error) => console.error(error))

const renderPage = async (page) => {
  const render = await renderPromise

  return render(page, renderToString)
}

if (import.meta.env.PROD) {
  createServer(renderPage${options})
}

export default renderPage
`,
}
