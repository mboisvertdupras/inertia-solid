import type { LiveOptions } from '@inertiajs/core'
import { echoLive, type EchoOptions as CoreEchoOptions } from '@inertiajs/core/echo'

/** `@laravel/echo-solid` does not exist, so there is no bound Echo instance to fall back on: `resolve` is required. */
export type EchoOptions = CoreEchoOptions & Required<Pick<CoreEchoOptions, 'resolve'>>

/** Delivers live prop updates over the Laravel Echo instance that `resolve` returns. */
export const echo = (options: EchoOptions): LiveOptions =>
  echoLive({ echo: options.resolve, echoIsConfigured: () => true }, options)
