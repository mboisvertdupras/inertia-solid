import { Head, Link } from '@inertia-solid/solid'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader } from '~/components/ui/card'

const errors: Partial<Record<number, { title: string; description: string }>> = {
  403: { title: '403: Forbidden', description: 'Sorry, you are forbidden from accessing this page.' },
  404: { title: '404: Page Not Found', description: 'Sorry, the page you are looking for could not be found.' },
  500: { title: '500: Server Error', description: 'Whoops, something went wrong on our servers.' },
  503: { title: '503: Service Unavailable', description: 'Sorry, we are doing some maintenance. Please check back soon.' },
}

export default function ErrorPage(props: { error: { status: number; message: string } }) {
  const known = () => errors[props.error.status]
  const title = () => known()?.title ?? `${props.error.status}: Error`
  const description = () => known()?.description ?? props.error.message

  return (
    <>
      <Head title={title()} />
      <Card class="mx-auto w-full max-w-md text-center">
        <CardHeader class="justify-items-center gap-3">
          <h1 class="text-2xl font-semibold tracking-tight">{title()}</h1>
          <CardDescription>{description()}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button as={Link} href="/">
            Back home
          </Button>
        </CardContent>
      </Card>
    </>
  )
}
