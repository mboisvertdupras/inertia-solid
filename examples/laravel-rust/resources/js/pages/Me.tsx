import { Head, usePage } from '@inertia-solid/solid'
import { PageHeader } from '~/components/page-header'
import { Card, CardContent } from '~/components/ui/card'

export default function Me() {
  const page = usePage()
  const rows = [
    { label: 'Name', id: 'me-name', value: () => page.props.auth?.user.name, class: 'font-medium' },
    { label: 'URL', id: 'me-url', value: () => page.url, class: 'font-mono text-sm' },
    { label: 'Component', id: 'me-component', value: () => page.component, class: 'font-mono text-sm' },
  ]

  return (
    <>
      <Head title="Me" />
      <PageHeader
        title="Me"
        description="The signed-in user is a shared prop. The URL and component come from the page object."
      />
      <Card>
        <CardContent>
          <dl class="divide-y">
            {rows.map((row) => (
              <div class="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-6">
                <dt class="w-28 shrink-0 text-muted-foreground">{row.label}</dt>
                <dd id={row.id} class={row.class}>
                  {row.value()}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </>
  )
}
