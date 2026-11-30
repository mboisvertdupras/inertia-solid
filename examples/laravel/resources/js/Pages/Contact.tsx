import { Head, useForm } from '@inertia-solid/solid'
import { Show } from 'solid-js'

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
      <h1>Contact</h1>
      <form onSubmit={submit}>
        <p>
          <label>
            Name{' '}
            <input
              id="name"
              type="text"
              value={form.data.name}
              onInput={(e) => form.setData('name', e.currentTarget.value)}
            />
          </label>
          <Show when={form.errors.name}>
            <span id="error-name" role="alert">
              {form.errors.name}
            </span>
          </Show>
        </p>
        <p>
          <label>
            Email{' '}
            <input
              id="email"
              type="text"
              value={form.data.email}
              onInput={(e) => form.setData('email', e.currentTarget.value)}
            />
          </label>
          <Show when={form.errors.email}>
            <span id="error-email" role="alert">
              {form.errors.email}
            </span>
          </Show>
        </p>
        <p>
          <label>
            Message{' '}
            <textarea
              id="message"
              value={form.data.message}
              onInput={(e) => form.setData('message', e.currentTarget.value)}
            />
          </label>
          <Show when={form.errors.message}>
            <span id="error-message" role="alert">
              {form.errors.message}
            </span>
          </Show>
        </p>
        <button type="submit" disabled={form.processing}>
          {form.processing ? 'Sending…' : 'Send'}
        </button>
      </form>
    </>
  )
}
