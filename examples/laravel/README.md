# Laravel example

A minimal Laravel 13 app that runs on the Solid adapter from this workspace. It needs PHP 8.4 or later and has no database. Pages live in `resources/js/Pages`, and `HandleInertiaRequests` shares a fixed `auth.user`.

From this folder:

```sh
composer install
cp .env.example .env
php artisan key:generate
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
