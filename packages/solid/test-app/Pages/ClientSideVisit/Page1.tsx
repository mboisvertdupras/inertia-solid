import type { Page } from '@inertiajs/core'
import { router } from '@inertia-solid/solid'
import { createSignal } from 'solid-js'

interface PageProps {
  foo: string
  bar: string
}

export default (props: PageProps) => {
  const [errors, setErrors] = createSignal(0)
  const [finished, setFinished] = createSignal(0)
  const [success, setSuccess] = createSignal(0)
  const random = Math.random()

  const bagErrors = () => {
    router.replace({
      preserveState: true,
      props: (current: Page['props']) => ({ ...current, errors: { bag: { foo: 'bar' } } }),
      errorBag: 'bag',
      onError: (err) => {
        setErrors(Object.keys(err).length)
      },
      onFinish: () => setFinished((n) => n + 1),
      onSuccess: () => setSuccess((n) => n + 1),
    })
  }

  const defaultErrors = () => {
    router.replace({
      preserveState: true,
      props: (current: PageProps) => ({ ...current, errors: { foo: 'bar', baz: 'qux' } }),
      onError: (err) => {
        setErrors(Object.keys(err).length)
      },
      onFinish: () => setFinished((n) => n + 1),
      onSuccess: () => setSuccess((n) => n + 1),
    })
  }

  const preserveUrlErrors = () => {
    router.post(
      '/client-side-visit',
      {},
      {
        preserveUrl: true,
        onError: (err) => {
          setErrors(Object.keys(err).length)
        },
      },
    )
  }

  const replace = () => {
    router.replace({
      preserveState: true,
      props: (current) => ({ ...current, foo: 'foo from client' }),
      onFinish: () => setFinished((n) => n + 1),
      onSuccess: () => setSuccess((n) => n + 1),
    })
  }

  const replaceAndPreserveStateWithErrors = (errors = {}) => {
    router.replace({
      preserveState: 'errors',
      props: (current: PageProps) => ({ ...current, errors }),
    })
  }

  const push = () => {
    router.push({
      url: '/client-side-visit-2',
      component: 'ClientSideVisit/Page2',
      props: { baz: 'baz from client' },
    })
  }

  const pushSameUrl = () => {
    router.push({
      url: '/client-side-visit',
      component: 'ClientSideVisit/Page1',
      props: (current: PageProps) => ({ ...current, foo: 'foo from client' }),
    })
  }

  return (
    <div>
      <div>{props.foo}</div>
      <div>{props.bar}</div>
      <button onClick={replace}>Replace</button>
      <button onClick={() => replaceAndPreserveStateWithErrors({ name: 'Field is required' })}>
        Replace with errors
      </button>
      <button onClick={() => replaceAndPreserveStateWithErrors()}>Replace without errors</button>
      <button onClick={push}>Push</button>
      <button onClick={pushSameUrl}>Push same URL</button>
      <button onClick={defaultErrors}>Errors (default)</button>
      <button onClick={bagErrors}>Errors (bag)</button>
      <button onClick={preserveUrlErrors}>Errors (preserveUrl)</button>
      <div>Errors: {errors()}</div>
      <div>Finished: {finished()}</div>
      <div>Success: {success()}</div>
      <div id="random">Random: {random}</div>
    </div>
  )
}
