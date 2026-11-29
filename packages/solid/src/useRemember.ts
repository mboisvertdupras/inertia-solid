import type { Signal } from 'solid-js'
import { notImplemented } from './notImplemented'

/**
 * Like `createSignal`, but the value is saved to and restored from Inertia's history state under `key`.
 * `excludeKeys` is read on each save and lists object keys to leave out of the remembered copy.
 */
export default function useRemember<State>(
  _initialState: State,
  _key?: string,
  _excludeKeys?: () => string[],
): Signal<State> {
  return notImplemented('useRemember')
}
