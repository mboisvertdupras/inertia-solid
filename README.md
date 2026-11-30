# inertia-solid

Inertia.js v3 client adapter for Solid 2.0 — work in progress

The design note is in [docs/design.md](docs/design.md). It covers the public API, how each part uses Solid 2.0, and where the adapter differs from the React adapter.

## Live props over Laravel Echo

`@laravel/echo-solid` does not exist, so the adapter has no bound Echo instance to fall back on. A bare `echo()` is not supported: pass `resolve`, a function that returns your Echo instance.

```ts
import { createInertiaApp } from '@inertia-solid/solid'
import { echo } from '@inertia-solid/solid/echo'
import Echo from 'laravel-echo'

// Echo connects when it is constructed, so build it on the first subscription.
let instance: Echo<'reverb'> | undefined

createInertiaApp({
  live: echo({ resolve: () => (instance ??= new Echo<'reverb'>({ broadcaster: 'reverb' /* , ... */ })) }),
  // ...
})
```
