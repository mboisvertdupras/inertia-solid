# Deploying the Laravel for Rust example

Follows the Laravel for Rust [deployment guide](https://laravel.com/rust/docs/0.x/deployment). The app compiles to one binary with its migrations built in. A static musl build runs on any x86-64 Linux server, whatever its glibc version.

## Build

Needs the musl target and `musl-gcc` (bundled SQLite and mimalloc are C code):

```sh
rustup target add x86_64-unknown-linux-musl
sudo apt install musl-tools

pnpm --filter @inertia-solid/example-laravel-rust build
cd examples/laravel-rust
cargo build --release --target x86_64-unknown-linux-musl
```

The binary is `target/x86_64-unknown-linux-musl/release/laravel-rust`. Check that it is static:

```sh
file target/x86_64-unknown-linux-musl/release/laravel-rust
ldd target/x86_64-unknown-linux-musl/release/laravel-rust
```

## What goes on the server

Put these in one directory, such as `/srv/laravel-rust`:

```text
laravel-rust          the binary
.env                  created on the server, never committed
public/build/         the built frontend assets and manifest.json
resources/views/      app.html, the root view
storage/app/          the SQLite file lives here
storage/framework/sessions/
storage/logs/
```

The binary reads `public/`, `resources/views/` and `storage/` from its working directory. It does not read `database/migrations` or `resources/js` at run time. The server user must be able to write to `storage/`.

## Environment

Copy the values below into `.env` (or set them in the process manager):

```ini
APP_ENV=production
APP_DEBUG=false
APP_KEY=
APP_URL=https://example.com
DB_CONNECTION=sqlite
DATABASE_URL=sqlite://storage/app/database.sqlite?mode=rwc
SESSION_DRIVER=file
CACHE_STORE=memory
QUEUE_CONNECTION=sync
INERTIA_SSR=false
SERVER_HOST=127.0.0.1
SERVER_PORT=8000
```

- Generate the key on the server and paste it into `APP_KEY`: `./laravel-rust key:generate --show`. Use a different key from development.
- In production the app only answers requests whose host is the host of `APP_URL` or a subdomain of it. Other hosts get a `400`. Have the proxy pass the original `Host` header.
- `SERVER_HOST` defaults to `127.0.0.1`. Use `0.0.0.0` only in a container. `SERVER_PORT` sets the port. `SERVER_SHUTDOWN_TIMEOUT` (default 20 seconds) controls how long in-flight requests get on shutdown.
- If the process starts outside the app directory, set `APP_BASE_PATH` in the process manager's environment. It has no effect in `.env`.

## Database

Run migrations on each deploy, before the new binary serves traffic. `--force` skips the production confirmation prompt:

```sh
./laravel-rust migrate --force
```

The `/books` page needs the seeded books. Seed once. The seeder is not idempotent, so a second run inserts the books again:

```sh
./laravel-rust db:seed --force
```

## Health check

`GET /up` returns `200` once the app has started.

## Behind nginx

The app sees plain HTTP from nginx. Laravel for Rust ignores `X-Forwarded-*` headers unless the proxy is trusted, so `request.ip()` is the proxy's address and generated URLs start with `http://`. To trust a local nginx, add this to `src/app.rs` and rebuild (the [middleware guide](https://laravel.com/rust/docs/0.x/middleware#trusting-proxies) explains the options):

```rust
.with_middleware(|middleware, _| {
    middleware.trust_proxies(["127.0.0.1"]);
    // existing middleware setup stays as it is
})
```

An nginx `server` block for `example.com`, with TLS configured as usual:

```nginx
location / {
    proxy_pass http://127.0.0.1:8000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

## systemd

`/etc/systemd/system/laravel-rust.service`:

```ini
[Unit]
Description=Laravel for Rust example
After=network.target

[Service]
User=www-data
WorkingDirectory=/srv/laravel-rust
ExecStart=/srv/laravel-rust/laravel-rust
Restart=always
RestartSec=2
TimeoutStopSec=30

[Install]
WantedBy=multi-user.target
```

`WorkingDirectory` is the app directory, so `.env`, `public/`, `resources/` and `storage/` are found without `APP_BASE_PATH`. `TimeoutStopSec` stays longer than `SERVER_SHUTDOWN_TIMEOUT`.

To deploy a new version, replace the binary and `public/build/`, run `./laravel-rust migrate --force`, then `systemctl restart laravel-rust`.
