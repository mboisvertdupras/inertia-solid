import { notImplemented } from './notImplemented'

/** Reactive object: `value`, `loading` and `loaded` are getters, read them in JSX or a memo. */
export interface InertiaProp<T> {
  readonly value: T | undefined
  readonly loading: boolean
  readonly loaded: boolean
}

/** Reads one (dot-path) page prop. */
export default function useProp<T = unknown>(_name: string): InertiaProp<T> {
  return notImplemented('useProp')
}
