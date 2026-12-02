# Laravel for Rust example

The same pages as [examples/laravel](../laravel/README.md), served by a Laravel for Rust (beta) application instead of PHP. The frontend uses the Solid adapter from this workspace, unchanged. It needs Rust 1.99 or later and uses a SQLite database for the `/books` page. Pages live in `resources/js/pages`, and `HandleInertiaRequests` shares a fixed `auth.user`.

This example has no server-side rendering. The client renders every page.

From this folder:

```sh
cp .env.example .env
cargo run -- key:generate
cargo run -- migrate --seed
```

From the repo root:

```sh
pnpm install
pnpm --filter @inertia-solid/example-laravel-rust build
```

Back in this folder:

```sh
cargo run
```

Open http://127.0.0.1:8000. Set `SERVER_PORT` to listen on another port. For hot reload, run `pnpm --filter @inertia-solid/example-laravel-rust dev` next to `cargo run`.

## Same pages as the PHP example

`resources/js/pages/*.tsx`, `resources/js/layouts/Layout.tsx`, the Solid UI components in `resources/js/components` and `resources/js/lib`, and the stylesheets in `resources/css` are copies of the files in `examples/laravel/resources`, except `Demo.tsx`, which only this example has. `check:pages` compares them with plain `diff`:

```sh
pnpm --filter @inertia-solid/example-laravel-rust check:pages
```

The server differs in two ways:

- Validation messages in the Contact form come from Laravel for Rust and may be worded differently.
- Laravel for Rust adds a `head` prop with the page title. This example leaves the adapter's `serverHead` option off, so the prop is unused and `Head` sets the title in the browser, as in the PHP example.

## Tests

`cargo test` renders every page through the full application and asserts its component and props, the deferred `stats` on `/books`, partial reloads, and the Contact form's errors and flash message.

`test:e2e` drives Chromium through the pages against the release binary on its own migrated and seeded database. Build the frontend and the binary first:

```sh
pnpm --filter @inertia-solid/example-laravel-rust build
cargo build --release
pnpm --filter @inertia-solid/example-laravel-rust test:e2e
```
