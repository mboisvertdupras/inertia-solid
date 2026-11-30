import { router } from '@inertiajs/core'
import { cloneDeep } from 'es-toolkit'
import { createEffect, createSignal, untrack, type Signal } from 'solid-js'

/** The value saved under `key` in the history state, copied so later changes never reach the history entry. */
export function restoreRemembered<T>(key: string | undefined): T | undefined {
  const restored = router.restore<T>(key)

  return restored === undefined ? undefined : cloneDeep(restored)
}

/**
 * Saves `read()` under `key` each time it changes, and once at setup.
 * Top-level keys listed by `excludeKeys`, read at save time, are left out when the value is an object.
 */
export function rememberEffect<T>(key: string | undefined, read: () => T, excludeKeys?: () => readonly string[]): void {
  createEffect(read, (value) => {
    const excluded = untrack(() => excludeKeys?.() ?? [])

    if (excluded.length > 0 && typeof value === 'object' && value !== null) {
      const filtered = { ...value } as Record<string, unknown>
      excluded.forEach((name) => delete filtered[name])
      router.remember(filtered, key)
    } else {
      router.remember(value, key)
    }
  })
}

/**
 * Like `createSignal`, but the value is saved to and restored from Inertia's history state under `key`.
 * `excludeKeys` is read on each save and lists object keys to leave out of the remembered copy.
 * The state cannot be a function, because `createSignal` would treat it as a compute function.
 */
export default function useRemember<State>(
  initialState: State,
  key?: string,
  excludeKeys?: () => string[],
): Signal<State> {
  const restored = restoreRemembered<State>(key)
  const signal = createSignal<State>((restored === undefined ? initialState : restored) as Exclude<State, Function>)

  rememberEffect(key, signal[0], excludeKeys)

  return signal
}
