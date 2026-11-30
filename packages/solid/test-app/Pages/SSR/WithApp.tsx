import type { Page } from '@inertiajs/core'
import type { JSX } from '@solidjs/web'
import { createContext, useContext } from 'solid-js'

type WithAppValue = {
  injected: string
  locale: string
  component: string
}

export const WithAppContext = createContext<WithAppValue>({
  injected: 'not-injected',
  locale: 'not-injected',
  component: 'not-injected',
})

/**
 * Hydration ids are positional, so the client must wrap the app in the same provider as the server's `withApp`.
 * ssr-auto.tsx passes this to `createInertiaApp`, and app.tsx applies it on the ssr-auto routes.
 */
export const provideWithApp = (app: () => JSX.Element, page: Page<{ locale?: string }>) => {
  const value = {
    injected: 'injected-via-withApp',
    locale: page.props.locale ?? 'unknown',
    component: page.component,
  }

  return <WithAppContext value={value}>{app()}</WithAppContext>
}

export default () => {
  const withAppValue = useContext(WithAppContext)

  return (
    <div>
      <h1 data-testid="with-app-title">SSR WithApp</h1>
      <p data-testid="with-app-value">Value: {withAppValue.injected}</p>
      <p data-testid="with-app-locale">Locale: {withAppValue.locale}</p>
      <p data-testid="with-app-component">Component: {withAppValue.component}</p>
    </div>
  )
}
