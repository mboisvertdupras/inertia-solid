import { router } from '@inertiajs/core'
import { cloneDeep } from 'es-toolkit'
import { createEffect, createSignal, type Signal } from 'solid-js'

/** The value saved under `key` in the history state, copied so later changes never reach the history entry. */
export function restoreRemembered<T>(key: string | undefined): T | undefined {
  const restored = router.restore<T>(key)

  return restored === undefined ? undefined : cloneDeep(restored)
}

/**
 * Saves `read()` under `key` each time it changes, and once at setup.
 * Top-level keys listed by `excludeKeys` are left out when the value is an object.
 */
export function rememberEffect<T>(key: string | undefined, read: () => T, excludeKeys?: () => readonly string[]): void {
  createEffect(
    () => [read(), excludeKeys?.() ?? []] as const,
    ([value, excluded]) => {
      if (excluded.length > 0 && typeof value === 'object' && value !== null) {
        const filtered = { ...value } as Record<string, unknown>
        excluded.forEach((name) => delete filtered[name])
        router.remember(filtered, key)
      } else {
        router.remember(value, key)
      }
    },
  )
}

/**
 * Like `createSignal`, but the value is saved to and restored from Inertia's history state under `key`.
 * `excludeKeys` is read on each save and lists object keys to leave out of the remembered copy.
 */
export default function useRemember<State>(
  initialState: State,
  key?: string,
  excludeKeys?: () => string[],
): Signal<State> {
  const signal = createSignal(
    (restoreRemembered<State>(key) ?? initialState) as Exclude<State, Function>,
  ) as unknown as Signal<State>

  rememberEffect(key, signal[0], excludeKeys)

  return signal
}
