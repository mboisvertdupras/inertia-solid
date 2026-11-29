import { router } from '@inertia-solid/solid'

export default function Home() {
  return (
    <>
      <h1>Home</h1>
      <button type="button" onClick={() => router.post('/flash')}>
        Send flash
      </button>
    </>
  )
}
