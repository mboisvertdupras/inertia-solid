import type { VisitOptions } from '@inertiajs/core'
import { createInertiaApp, type ResolvedComponent, router } from '@inertia-solid/solid'
import { WithAppContext } from './Pages/SSR/WithApp'

window.testing = { Inertia: router }

const params = new URLSearchParams(window.location.search)

// Solid has no strict mode, so the `strictMode` option and its spec have no counterpart here
createInertiaApp<{ locale?: string }>({
  resolve: async (name) => {
    const pages = import.meta.glob<ResolvedComponent>('./Pages/**/*.tsx', { eager: true })

    if (name === 'DeferredProps/InstantReload') {
      await new Promise((resolve) => setTimeout(resolve, 50))
    }

    return pages[`./Pages/${name}.tsx`]
  },
  progress: {
    delay: 0,
    color: 'red',
  },
  ...(params.has('withAppDefaults') && {
    defaults: {
      visitOptions: (href: string, options: VisitOptions) => {
        return { headers: { ...options.headers, 'X-From-App-Defaults': 'test' } }
      },
    },
  }),
  withApp(app, { page }) {
    const value = {
      injected: 'injected-via-withApp',
      locale: page.props.locale ?? 'unknown',
      component: page.component,
    }

    return <WithAppContext value={value}>{app()}</WithAppContext>
  },
})
