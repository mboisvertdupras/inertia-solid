import { Link, usePage } from '@inertia-solid/solid'
import type { JSX } from '@solidjs/web'
import { Show } from 'solid-js'

export default function Layout(props: { children?: JSX.Element }) {
  const page = usePage()

  return (
    <div>
      <header>
        <nav>
          <Link href="/">Home</Link> <Link href="/about">About</Link> <Link href="/me">Me</Link>{' '}
          <Link href="/contact">Contact</Link> <Link href="/books">Books</Link>
        </nav>
        <p id="user">Signed in as {page.props.auth.user.name}</p>
        <Show when={page.flash.message}>
          <p id="flash" role="status">
            {page.flash.message}
          </p>
        </Show>
      </header>
      <main>{props.children}</main>
    </div>
  )
}
