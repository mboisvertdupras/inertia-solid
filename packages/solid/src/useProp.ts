import { propRefreshes } from '@inertiajs/core'
import { get } from 'es-toolkit/compat'
import { createSignal, onSettled } from 'solid-js'
import usePage from './usePage'

/** Reactive object: `value`, `loading` and `loaded` are getters, read them in JSX or a memo. */
export interface InertiaProp<T> {
  readonly value: T | undefined
  readonly loading: boolean
  readonly loaded: boolean
}

/** Reads one (dot-path) page prop. */
export default function useProp<T = unknown>(name: string): InertiaProp<T> {
  const page = usePage()
  const [loading, setLoading] = createSignal(propRefreshes.isRefreshing(name))

  if (typeof window !== 'undefined') {
    onSettled(() => {
      const sync = () => setLoading(propRefreshes.isRefreshing(name))
      const unsubscribe = propRefreshes.onChange(sync)
      sync()
      return unsubscribe
    })
  }

  return {
    get value() {
      return get(page.props, name) as T | undefined
    },
    get loading() {
      return loading()
    },
    get loaded() {
      return get(page.props, name) !== undefined
    },
  }
}
