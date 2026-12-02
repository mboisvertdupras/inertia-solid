import { Head, Link, router } from '@inertia-solid/solid'
import { PageHeader } from '~/components/page-header'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '~/components/ui/card'

const tour = [
  { href: '/me', title: 'Me', text: 'Shared props from the server, read with usePage.' },
  { href: '/contact', title: 'Contact', text: 'A form with useForm, server validation errors and a flash message.' },
  { href: '/books', title: 'Books', text: 'Rows from SQLite, deferred stats and a partial reload.' },
]

export default function Home() {
  return (
    <>
      <Head title="Home" />
      <PageHeader
        title="Home"
        description="Solid 2.0 pages served through Inertia v3 and the @inertia-solid/solid adapter. Each link in the header is a visit without a page reload."
      />
      <Card>
        <CardHeader>
          <CardTitle>Flash message</CardTitle>
          <CardDescription>
            The button posts to /flash. The server flashes a message with the redirect, and the layout shows it above.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" onClick={() => router.post('/flash')}>
            Send flash
          </Button>
        </CardContent>
      </Card>
      <div class="grid gap-4 sm:grid-cols-3">
        {tour.map((stop) => (
          <Card size="sm">
            <CardHeader>
              <CardTitle>{stop.title}</CardTitle>
              <CardDescription>{stop.text}</CardDescription>
            </CardHeader>
            <CardFooter>
              <Button as={Link} href={stop.href} variant="outline" size="sm">
                Open {stop.title}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </>
  )
}
