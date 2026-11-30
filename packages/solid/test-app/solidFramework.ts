import type { FrameworkConfig } from '@inertiajs/vite'

export const solidFramework: FrameworkConfig = {
  package: '@inertia-solid/solid',
  extensions: ['.tsx', '.jsx'],
  extractDefault: true,
  ssr: (configureCall, options) => `
import createServer from '@inertia-solid/solid/server'
import { renderToStream } from '@solidjs/web'

const renderPromise = ${configureCall}

renderPromise.catch((error) => console.error(error))

const renderPage = async (page) => {
  const render = await renderPromise

  return render(page, renderToStream)
}

if (import.meta.env.PROD) {
  createServer(renderPage${options})
}

export default renderPage
`,
}
