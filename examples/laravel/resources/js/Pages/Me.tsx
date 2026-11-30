import { Head, usePage } from '@inertia-solid/solid'

export default function Me() {
  const page = usePage()

  return (
    <>
      <Head title="Me" />
      <h1>Me</h1>
      <dl>
        <dt>Name</dt>
        <dd id="me-name">{page.props.auth.user.name}</dd>
        <dt>URL</dt>
        <dd id="me-url">{page.url}</dd>
        <dt>Component</dt>
        <dd id="me-component">{page.component}</dd>
      </dl>
    </>
  )
}
