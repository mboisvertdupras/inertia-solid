import { Head, useForm } from '@inertia-solid/solid'
import { Show } from 'solid-js'
import { PageHeader } from '~/components/page-header'
import { Button } from '~/components/ui/button'
import { Card, CardContent } from '~/components/ui/card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Textarea } from '~/components/ui/textarea'

function FieldError(props: { id: string; message?: string }) {
  return (
    <Show when={props.message}>
      <p id={props.id} role="alert" class="text-sm text-destructive">
        {props.message}
      </p>
    </Show>
  )
}

export default function Contact() {
  const form = useForm({ name: '', email: '', message: '' })

  function submit(event: SubmitEvent) {
    event.preventDefault()
    form.post('/contact', {
      preserveScroll: true,
      onSuccess: () => form.reset(),
    })
  }

  return (
    <>
      <Head title="Contact" />
      <PageHeader
        title="Contact"
        description="Submit the form empty to see the validation errors the server sends back. A valid message redirects back with a flash message."
      />
      <Card>
        <CardContent>
          <form onSubmit={submit} class="grid gap-5">
            <div class="grid gap-2">
              <Label for="name">Name</Label>
              <Input
                id="name"
                type="text"
                autocomplete="name"
                value={form.data.name}
                onInput={(e) => form.setData('name', e.currentTarget.value)}
                aria-invalid={form.errors.name ? 'true' : undefined}
                aria-describedby={form.errors.name ? 'error-name' : undefined}
              />
              <FieldError id="error-name" message={form.errors.name} />
            </div>
            <div class="grid gap-2">
              <Label for="email">Email</Label>
              <Input
                id="email"
                type="text"
                inputmode="email"
                autocomplete="email"
                value={form.data.email}
                onInput={(e) => form.setData('email', e.currentTarget.value)}
                aria-invalid={form.errors.email ? 'true' : undefined}
                aria-describedby={form.errors.email ? 'error-email' : undefined}
              />
              <FieldError id="error-email" message={form.errors.email} />
            </div>
            <div class="grid gap-2">
              <Label for="message">Message</Label>
              <Textarea
                id="message"
                value={form.data.message}
                onInput={(e) => form.setData('message', e.currentTarget.value)}
                aria-invalid={form.errors.message ? 'true' : undefined}
                aria-describedby={form.errors.message ? 'error-message' : undefined}
              />
              <FieldError id="error-message" message={form.errors.message} />
            </div>
            <div>
              <Button type="submit" disabled={form.processing}>
                {form.processing ? 'Sending…' : 'Send'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  )
}
