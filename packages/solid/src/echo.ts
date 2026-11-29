import type { LiveOptions } from '@inertiajs/core'
import type { EchoOptions } from '@inertiajs/core/echo'
import { notImplemented } from './notImplemented'

export type { EchoOptions }

/** Delivers live prop updates over a Laravel Echo instance. */
export const echo = (_options: EchoOptions = {}): LiveOptions => notImplemented('echo')
