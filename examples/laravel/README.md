# Laravel example

A minimal Laravel 13 app that runs on the Solid adapter from this workspace. It needs PHP 8.4 or later and uses a SQLite database for the `/books` page. Pages live in `resources/js/Pages`, and `HandleInertiaRequests` shares a fixed `auth.user`.

From this folder:

```sh
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
```

From the repo root:

```sh
pnpm install
pnpm --filter @inertia-solid/example-laravel build
```

Back in this folder:

```sh
php artisan serve --port=8791
```

Open http://127.0.0.1:8791. For hot reload, run `pnpm --filter @inertia-solid/example-laravel dev` next to `php artisan serve`.

## Server-side rendering

`pnpm --filter @inertia-solid/example-laravel build` builds the client bundle and the SSR bundle (`bootstrap/ssr/ssr.js`, from `resources/js/ssr.tsx`). The client hydrates the server markup, so `Layout` and `Pages` are shared by both entries. Inertia's Laravel config enables SSR by default and finds the bundle on its own.

To serve the app with SSR, start the SSR server next to `php artisan serve`:

```sh
php artisan inertia:start-ssr
```

`curl http://127.0.0.1:8791` then returns the rendered page inside the app root. Stop the SSR server with `php artisan inertia:stop-ssr`. Rebuild and restart it after every change to `resources/js`.
