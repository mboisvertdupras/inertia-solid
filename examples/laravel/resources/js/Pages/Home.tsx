import { Head, router } from '@inertia-solid/solid'

export default function Home() {
  return (
    <>
      <Head title="Home" />
      <h1>Home</h1>
      <button type="button" onClick={() => router.post('/flash')}>
        Send flash
      </button>
    </>
  )
}
