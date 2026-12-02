import { Link, usePage } from '@inertia-solid/solid'
import type { JSX } from '@solidjs/web'
import { For, Show } from 'solid-js'
import { Alert, AlertDescription, AlertTitle } from '~/components/ui/alert'
import { Button } from '~/components/ui/button'

const navigation = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/me', label: 'Me' },
  { href: '/contact', label: 'Contact' },
  { href: '/books', label: 'Books' },
]

export default function Layout(props: { children?: JSX.Element }) {
  const page = usePage()
  const isActive = (href: string) => page.url.split(/[?#]/)[0] === href

  return (
    <div class="min-h-svh">
      <header class="border-b">
        <div class="mx-auto flex max-w-4xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <span class="font-semibold tracking-tight">inertia-solid</span>
          <nav aria-label="Main" class="order-last flex w-full flex-wrap gap-1 sm:order-none sm:w-auto sm:flex-1">
            <For each={navigation}>
              {(item) => (
                <Button
                  as={Link}
                  href={item.href}
                  variant={isActive(item.href) ? 'secondary' : 'ghost'}
                  size="sm"
                  aria-current={isActive(item.href) ? 'page' : undefined}
                >
                  {item.label}
                </Button>
              )}
            </For>
          </nav>
          <Show when={page.props.auth}>
            {(auth) => (
              <p id="user" class="ml-auto text-xs text-muted-foreground">
                Signed in as {auth().user.name}
              </p>
            )}
          </Show>
        </div>
      </header>
      <main class="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-12">
        <Show when={page.flash.message}>
          <Alert role="status">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <AlertTitle>Flash message</AlertTitle>
            <AlertDescription id="flash">
              {page.flash.message}
            </AlertDescription>
          </Alert>
        </Show>
        {props.children}
      </main>
    </div>
  )
}
