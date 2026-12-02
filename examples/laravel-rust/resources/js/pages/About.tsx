import { Head } from '@inertia-solid/solid'
import { PageHeader } from '~/components/page-header'
import { Card, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'

const parts = [
  {
    title: 'Adapter',
    text: '@inertia-solid/solid connects Solid to Inertia. These pages use its Link, Head, Deferred, useForm and usePage, and the router for visits and partial reloads.',
  },
  {
    title: 'Inertia v3',
    text: 'The server answers every visit with the page component name and its props. Inertia swaps the page in the browser without a full reload.',
  },
  {
    title: 'Solid 2.0',
    text: 'Pages are Solid 2.0 components. Props and form state are read reactively, so a partial reload updates only what changed.',
  },
  {
    title: 'Server',
    text: 'The same pages run unchanged on every server that speaks the Inertia protocol. Validation, flash messages and the books query live on the server.',
  },
]

export default function About() {
  return (
    <>
      <Head title="About" />
      <PageHeader title="About" description="What this example is built from." />
      <div class="grid gap-4 sm:grid-cols-2">
        {parts.map((part) => (
          <Card>
            <CardHeader>
              <CardTitle>{part.title}</CardTitle>
              <CardDescription>{part.text}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </>
  )
}
