# Benchmark: Laravel for Rust against PHP Laravel

**Provisional.** Two other jobs shared the machine during every run. The 1-minute load average was 14.8 at the start and 11.2 at the end, and never fell below 1.0. Read each ratio within its own table. Absolute numbers moved by up to 2× between batches as the other jobs came and went.

Laravel for Rust served the same Inertia pages faster than PHP-FPM in every cell. In the main table it handled 7.1× to 9.6× the requests per second of PHP-FPM. On `/books` as an Inertia JSON visit at 50 concurrent connections, it served 2914 requests per second against 402. Its median latency was 16.6 ms against 122 ms. That figure is the median of 5 alternating 10-second runs per side, with ranges of 2799 to 3167 and 393 to 423. Both servers were CPU-bound on their two cores. In two other batches below, run while the machine was busier on average, the same cells gave Rust 4.2× to 6.7× the throughput of PHP-FPM, so read the gap as roughly 4× to 10× depending on what else the machine was running.

Octane with FrankenPHP served 1.4× to 1.7× the throughput of PHP-FPM. Laravel for Rust served 2.8× to 4.3× the throughput of Octane. The Octane cells ran in a later, busier batch, so their Rust-to-PHP-FPM ratios (4.8× to 6.7×) are lower than the main table's.

The gap shrinks when clients send no session cookie. Every request then creates a session file. Both frameworks also sweep the whole session folder on 2 of every 100 requests. In that case Rust served 638 requests per second against 381, and its p99 latency reached 3.4 s.

The raw `oha` output stayed out of the repo. [`resources/js/benchmark.json`](resources/js/benchmark.json) holds the summary that the demo page renders.

## Pages restyled after the measurements

The pages were restyled with Solid UI and Tailwind CSS after these runs. The benchmark was not run again. The server work per request is unchanged, and so is the size of the initial HTML. A first visit to `/books` returns 2268 bytes before and after, measured with `curl -s <url>/books | wc -c` against the release build with `APP_ENV=production`. Gzipped, it is 1060 bytes before and 1045 bytes after. Only the hashed asset names in the `<link>` and `<script>` tags differ.

The browser downloads more after the HTML. The app stylesheet grew from 10760 to 42873 bytes, and the app script grew from 244039 to 292213 bytes. The self-hosted Geist font adds one or two `woff2` files per first visit: Latin is 29400 bytes and Latin Extended is 16512 bytes. None of these files are part of the measured responses.

## Main results: PHP-FPM against Laravel for Rust

Each row is 5 runs per side of 10 seconds each, alternated PHP, Rust, PHP, Rust. Throughput is the median with the range in parentheses. Latencies are medians across the 5 runs. Memory is sampled during each run. PHP memory is the sum over the PHP-FPM master, 8 workers, and nginx. PSS counts each shared page once, so it is lower than the RSS sum. Every request returned `200`, with no errors.

| Page | Visit | c | PHP rps (range) | Rust rps (range) | Rust/PHP | PHP p50 / p95 / p99 ms | Rust p50 / p95 / p99 ms | PHP RSS / PSS MB | Rust RSS MB |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|
| `/about` | html | 10 | 359 (309–384) | 3421 (2153–3620) | 9.5× | 26.9 / 41.8 / 54 | 2.7 / 5.2 / 7.9 | 307 / 53 | 48 |
| `/about` | html | 50 | 337 (258–357) | 3251 (2208–3824) | 9.6× | 142.8 / 199.9 / 229.9 | 14.6 / 26.5 / 36.1 | 303 / 51 | 54 |
| `/about` | html | 100 | 335 (307–376) | 2646 (1808–3277) | 7.9× | 286.7 / 384.5 / 435.1 | 31.9 / 76.1 / 106.7 | 236 / 40 | 59 |
| `/about` | inertia | 10 | 465 (414–488) | 4049 (3683–4219) | 8.7× | 20.8 / 32.2 / 37.4 | 2.3 / 4.2 / 6 | 346 / 61 | 50 |
| `/about` | inertia | 50 | 439 (401–465) | 3498 (3247–4245) | 8× | 109.7 / 147.2 / 167.7 | 13 / 27.4 / 36.6 | 346 / 61 | 58 |
| `/about` | inertia | 100 | 460 (450–478) | 3706 (3280–3964) | 8.1× | 211.1 / 246.7 / 274.5 | 25.5 / 47 / 76.1 | 307 / 54 | 58 |
| `/books` | html | 10 | 318 (313–327) | 2516 (2423–2689) | 7.9× | 30.2 / 46.5 / 57 | 3.7 / 6.6 / 9.4 | 349 / 64 | 46 |
| `/books` | html | 50 | 311 (256–339) | 2475 (2427–2688) | 8× | 155.2 / 193.7 / 226.3 | 19.4 / 32.1 / 40.4 | 349 / 64 | 53 |
| `/books` | html | 100 | 328 (290–343) | 2432 (2181–2467) | 7.4× | 299.1 / 338.9 / 381 | 39.6 / 65.5 / 87.2 | 349 / 64 | 60 |
| `/books` | inertia | 10 | 408 (395–411) | 3152 (2895–3197) | 7.7× | 23.7 / 35.6 / 40.9 | 3.1 / 4.9 / 6.3 | 224 / 39 | 60 |
| `/books` | inertia | 50 | 402 (393–423) | 2914 (2799–3167) | 7.2× | 122 / 142.9 / 156.1 | 16.6 / 27.8 / 34.7 | 224 / 39 | 65 |
| `/books` | inertia | 100 | 408 (402–416) | 2894 (2809–3044) | 7.1× | 242.1 / 267.1 / 283.4 | 33.6 / 53.1 / 68.9 | 224 / 39 | 68 |

The ranges of the two sides never overlap in any row. The `/books` Inertia rows come from a second pass. The first pass ran while the load average was 13 to 14. It gave PHP 285, 289, and 265 requests per second and Rust 1359, 1511, and 1110 at c=10, 50, and 100. The rerun gave the same ordering, so both passes agree on the winner. The table shows the rerun. It started at a load average of 3.4, lower than the 7.4 to 13.9 at which the other main batches started, so these rows likely favor both sides more than the rest of the table does.

The PHP-FPM RSS sum moved between 224 and 349 MB from batch to batch, although the same processes ran throughout. The machine had about 4.7 GB in swap, so the kernel probably paged idle worker memory in and out (inferred, not traced). Rust ran as one process between 46 and 68 MB.

## Three servers at 50 connections: PHP-FPM, Octane, and Laravel for Rust

Each row is 5 runs per side of 10 seconds, alternated across the three servers, at c=50. All three sides sent `Accept-Encoding: identity`, so every side returned the same uncompressed bytes. Every request returned `200`.

| Page | Visit | PHP-FPM rps (range) | Octane rps (range) | Rust rps (range) | Octane/FPM | Rust/Octane | p50 ms FPM / Octane / Rust | RSS MB FPM (PSS) / Octane / Rust |
|---|---|--:|--:|--:|--:|--:|--:|--:|
| `/about` | html | 297 (285–301) | 404 (398–422) | 1746 (1609–1820) | 1.4× | 4.3× | 163.3 / 118.6 / 26.3 | 335 (55) / 143 / 61 |
| `/about` | inertia | 342 (315–354) | 510 (425–545) | 2025 (1705–2112) | 1.5× | 4× | 141.1 / 93.7 / 23.1 | 189 (31) / 169 / 56 |
| `/books` | html | 215 (188–245) | 364 (255–386) | 1025 (836–1395) | 1.7× | 2.8× | 220.7 / 131 / 45.8 | 333 (55) / 149 / 58 |
| `/books` | inertia | 380 (238–385) | 656 (333–673) | 2530 (1080–2901) | 1.7× | 3.9× | 129.1 / 73.8 / 18 | 324 (55) / 148 / 62 |

The load average rose from 2.3 to 11.9 during this batch, and the ranges are wide as a result. Rust lost the most throughput against the main table. It uses the most CPU per second of the three servers, so it has the most to lose when other jobs take CPU time (inferred).

The first run of this batch did not send `Accept-Encoding: identity`. By default `oha` sends `accept-encoding: gzip, compress, deflate, br`. Octane's Caddyfile compresses responses larger than 512 bytes, while nginx and Rust here send plain bodies. Octane therefore did extra work and sent 738 bytes where the others sent about 1.7 KB. The three larger cells were run again with `identity`. The `/about` Inertia row (209 to 256 bytes, never compressed) comes from the first run.

## Secondary cells

These cells used `/books` as an Inertia JSON visit at c=50.

| Cell | PHP-FPM rps (range) | Rust rps (range) | p50 / p99 ms PHP | p50 / p99 ms Rust |
|---|--:|--:|--:|--:|
| Partial reload of `stats` (`X-Inertia-Partial-Data: stats`), 5 runs | 360 (332–381) | 2238 (1748–2683) | 136.7 / 187.1 | 21.5 / 46 |
| No session cookie, session folder emptied before each run, 5 runs | 381 (365–390) | 638 (615–691) | 127.5 / 189.2 | 7.4 / 3367.5 |

The second table compares the static musl binary from [DEPLOY.md](DEPLOY.md) with the glibc binary. The two binaries alternated for 3 runs each.

| Binary | rps (range) | p50 / p99 ms | RSS MB |
|---|--:|--:|--:|
| glibc, `target/release/laravel-rust` | 3047 (2890–3097) | 16 / 34.4 | 68 |
| static musl, `target/x86_64-unknown-linux-musl/release/laravel-rust` | 2771 (2723–2865) | 17.7 / 37 | 64 |

The musl binary served about 9% fewer requests per second, and its range does not overlap the glibc range. Both binaries use mimalloc.

### Why the cookieless cell collapses for Rust

Without a cookie, every request starts a new session, and both frameworks write one file for it. Both also sweep the session folder on 2 of every 100 requests, inline in that request. The Laravel for Rust 0.1.4 file store (`collect_garbage` in `laravel-rust-http`) reads each folder entry's metadata through `tokio::fs`. Each `tokio::fs` call is a separate trip to the blocking thread pool. The sweep cost therefore grows with the number of session files, and the server writes a new file on every request.

The cookieless test showed the collapse in four back-to-back 3-second runs at c=50 without emptying the folder. Rust fell from 949 to 596, 332, and 231 requests per second as the folder grew from 0 to 12,756 files. At the same time Rust ran about 400 blocking threads and spent 60% of its CPU time in the kernel. PHP stayed between 327 and 376 requests per second over the same test.

A browser sends its session cookie on every Inertia visit, so the main cells reuse one session per server. That session cookie came from the server under test. Each side kept one session file for the whole batch.

## What limits each side

The limiter was measured with `pidstat` and `mpstat` during a separate 10-second run at c=50 on `/books` (Inertia JSON). That run is not part of the tables.

- **Laravel for Rust:** CPU on cores 0 and 1. The process used 155% CPU. Its 2 Tokio worker threads each used about 50% and waited 30% to 37% of the time for a core held by another job. About a third of its CPU time was kernel time from the file session store. Under load about 30 blocking-pool threads served `tokio::fs` calls, and they exited when the server went idle.
- **PHP-FPM:** CPU on cores 0 and 1. Each of the 8 workers used about 20% CPU and waited about 76% of the time for a core. Cores 0 and 1 were 99% to 100% busy. nginx used 6%.
- **oha:** It used 4% to 15% of a core on cores 2 and 3, so the load generator was not the limiter. Other jobs kept cores 2 and 3 about 90% busy.

Octane was not profiled.

The per-request CPU costs below are inferred from the main table. At 2914 requests per second on about 1.55 cores, Rust spends about 0.5 ms of CPU per `/books` JSON request. At 402 requests per second on about 1.6 cores, PHP-FPM spends about 4 ms. Under PHP-FPM, Laravel boots the application on every request. That boot is the usual cause of this cost, but this run did not profile inside PHP. A `/books` JSON response is about 1.8 KB, so 2914 responses per second is about 5 MB/s on loopback. That rate is far from any memory or network limit.

## Method

- **Pages:** `/about` is a static Inertia page with shared props only. `/books` reads 20 rows from SQLite on every request, and its deferred `stats` prop is not in the first response.
- **Visits:** `html` is a plain `GET`, which returns the root view with the page object. `inertia` sends `X-Inertia: true` and `X-Inertia-Version`, using the version from that server's own HTML page object.
- **Checks before timing:** `curl` fetched every cell first and checked the `200` status, the content type, and the body. HTML had to contain the page object. JSON had to name the right component, and `/books` had to carry 20 books ordered by year. Both servers answered a stale version with `409`.
- **Load:** `oha` 1.17.0 ran for a fixed 10 seconds with `-w`, so requests still in flight at the deadline finish and are counted. Each cell ran at 10, 50, and 100 connections. Before the timed runs, each side got one discarded 3-second warm-up run, and then the sides alternated for 5 runs each. The side that went first alternated from cell to cell.
- **CPU pinning:** Each server ran on cores 0 and 1 (`taskset -c 0,1`), and `oha` ran on cores 2 and 3. Only the server under test was busy during a run. The other servers stayed idle in the background.
- **Memory:** RSS (`VmRSS` in `/proc/<pid>/status`) and PSS (`Pss` in `/proc/<pid>/smaps_rollup`) were sampled 3 and 7 seconds into every timed run. Each run kept the larger sample, and the tables show the median across runs.
- **Correctness:** Every timed run returned only `200`, with no connection errors. Response sizes per cell stayed constant across runs and matched the `curl` bodies. For example, `/books` JSON was 1733 bytes from PHP and 1776 bytes from Rust, because Rust adds a `head` prop.
- **Load gate:** The gate query on the job board was run before and after the timed runs. Both times it showed this job and 2 other running jobs, so the results are provisional.

## Configuration per side

All sides used their own copy of the same 20 rows. A `diff` of the two SQLite `books` tables showed them identical. Each side's built frontend assets were in place. SSR was off on every side. Sessions used the file driver on `tmpfs`. Logging was set to `LOG_LEVEL=error`.

**PHP-FPM.** This side used a copy of `examples/laravel` with these settings:

- PHP 8.5.4 FPM, `pm = static` with `pm.max_children = 8`.
- opcache on with `opcache.validate_timestamps = 0`, and the JIT off.
- Installed with `composer install --no-dev --optimize-autoloader`, then `php artisan optimize`.
- `APP_ENV=production`, `APP_DEBUG=false`, `SESSION_DRIVER=file`, `CACHE_STORE=file`, and `INERTIA_SSR_ENABLED=false`. That last key is `inertia.ssr.enabled` in inertia-laravel 3.8.0, so no request tried to reach an SSR server.
- nginx 1.28.3 with 1 worker and no gzip, passing requests to PHP-FPM over a Unix socket.

The configs are [`bench/nginx.conf`](bench/nginx.conf) and [`bench/php-fpm.conf`](bench/php-fpm.conf).

A short probe at c=50 on `/books` JSON picked the worker count. With a cookie, in the order 4, 8, 16, 8, 4, 16, the probe gave 4 workers 169 and 354 requests per second, 8 workers 385 and 230, and 16 workers 300 and 231. An earlier cookieless round gave 4 workers 363 and 392, 8 workers 390 and 365, and 16 workers 363 and 337. Load noise is larger than the gap between 4 and 8 workers. The benchmark kept 8 workers, which tied on the medians and had the best single run.

opcache was checked directly. With opcache off, the same probe fell to 14 to 16 requests per second.

**Laravel for Rust.** This side ran Laravel for Rust 0.1.4 with these settings:

- The glibc release build `target/release/laravel-rust`, which uses mimalloc as its allocator.
- The same `.env` keys as [DEPLOY.md](DEPLOY.md): `APP_ENV=production`, `APP_DEBUG=false`, `SESSION_DRIVER=file`, `CACHE_STORE=memory`, and `INERTIA_SSR=false`. No measured route reads the cache.
- The app served HTTP itself, with no nginx in front. This benchmark measures the single process.

Tokio's runtime is built with `tokio::runtime::Runtime::new()` (`laravel-rust` 0.1.4, `src/foundation/console.rs`). That call starts one worker per core the process may use, and `taskset` allows two. Counting `/proc/<pid>/task` at idle showed 2 `tokio-rt-worker` threads, plus 10 SQLite connection threads and 1 log thread. Under load, extra threads with the same name appear in the blocking pool.

**Octane with FrankenPHP.** This side used a copy of the PHP-FPM app, set up with these commands and settings:

- `composer require laravel/octane` (2.26.0), then `php artisan octane:install --server=frankenphp`. Setup took about a minute.
- FrankenPHP 1.14.0, which bundles its own PHP 8.6.0, not the system PHP 8.5.4.
- `--workers=4`, from a probe in which 2 workers gave 295 and 375 requests per second, 4 workers gave 417 and 442, and 8 workers gave 425 and 429.
- `--max-requests=500`, the Octane default, so workers restart after 500 requests.

## Machine and versions

- **Machine:** 4 vCPU Intel Core (Haswell, no TSX), 1 thread per core, 7745 MB RAM. The kernel was Linux 7.0.0-44-generic.
- **Rust side:** rustc 1.100.1, `laravel-rust` 0.1.4, and `inertia-laravel-rust` 0.1.1, from `Cargo.lock`.
- **PHP side:** PHP 8.5.4, `laravel/framework` 13.44.1, and `inertiajs/inertia-laravel` 3.8.0, from `composer.lock`. Octane 2.26.0 ran on FrankenPHP 1.14.0.
- **Tools:** nginx 1.28.3 and oha 1.17.0.
- **Code:** commit `2a124eb`.

## What this does not measure

- The machine was shared with other jobs, so every number is provisional.
- Client and server ran on the same machine over loopback, with no real network.
- The Rust side had no reverse proxy in front. A production deploy behind nginx adds a hop that the PHP side already pays.
- No side ran SSR.
- No run requested static assets. Each side's built JS file is never fetched.
- Sessions sat on `tmpfs`, which makes the file session store cheaper than it would be on disk for both sides.
- The main cells reuse one session per server for all connections. Real traffic has one session per user.
- The PHP JIT stayed off and was not probed.
- POST requests were not measured, including the Contact form and its validation.
- Octane was measured only at c=50.

## Reproduce

These steps assume Linux, `taskset`, `oha` on `PATH`, PHP 8.5 with `php-fpm8.5`, nginx, and the Rust and frontend builds from [README.md](README.md). Choose a scratch folder outside the repo, on `tmpfs` as in the measured runs (for example under `/dev/shm`), and export it as `BENCH_DIR`. The package scripts read it.

1. Build both frontends from the repo root:

	```sh
	pnpm --filter @inertia-solid/example-laravel build
	pnpm --filter @inertia-solid/example-laravel-rust build
	```

2. From this folder, copy the PHP app to `$BENCH_DIR/php` without `vendor`, `node_modules`, `.env`, `bootstrap/ssr`, or the SQLite file. Then install it for production:

	```sh
	rsync -a --exclude vendor --exclude node_modules --exclude .env --exclude bootstrap/ssr --exclude 'database/*.sqlite' ../laravel/ "$BENCH_DIR/php/"
	cd "$BENCH_DIR/php"
	composer install --no-dev --optimize-autoloader
	cp .env.example .env
	# set APP_ENV=production, APP_DEBUG=false, APP_URL=http://127.0.0.1:18080,
	# LOG_LEVEL=error, and add INERTIA_SSR_ENABLED=false
	php artisan key:generate --force
	touch database/database.sqlite
	php artisan migrate --force && php artisan db:seed --force
	php artisan optimize
	```

3. From this folder, set up `$BENCH_DIR/rust` with the layout from [DEPLOY.md](DEPLOY.md). Point `public` and `resources/views` at this folder with symlinks:

	```sh
	mkdir -p "$BENCH_DIR/rust/storage/app" "$BENCH_DIR/rust/storage/framework/sessions" "$BENCH_DIR/rust/storage/logs" "$BENCH_DIR/rust/resources"
	ln -s "$PWD/public" "$BENCH_DIR/rust/public"
	ln -s "$PWD/resources/views" "$BENCH_DIR/rust/resources/views"
	cp .env.example "$BENCH_DIR/rust/.env"
	# set APP_ENV=production, APP_DEBUG=false, APP_URL=http://127.0.0.1:18081, LOG_LEVEL=error,
	# DATABASE_URL=sqlite://storage/app/bench.sqlite?mode=rwc, SERVER_PORT=18081
	cd "$BENCH_DIR/rust"
	"$OLDPWD/target/release/laravel-rust" key:generate
	"$OLDPWD/target/release/laravel-rust" migrate --force
	"$OLDPWD/target/release/laravel-rust" db:seed --force
	```

4. Optionally, copy `$BENCH_DIR/php` to `$BENCH_DIR/octane` and set `APP_URL=http://127.0.0.1:18082`. Then run `composer require laravel/octane --update-no-dev`, `php artisan octane:install --server=frankenphp`, and `php artisan optimize`.

5. Start the servers. The PHP side listens on port 18080, Rust on 18081, and Octane on 18082 with its admin port on 18083:

	```sh
	FPM_WORKERS=8 pnpm --filter @inertia-solid/example-laravel-rust bench:serve:php
	pnpm --filter @inertia-solid/example-laravel-rust bench:serve:rust
	OCTANE_WORKERS=4 pnpm --filter @inertia-solid/example-laravel-rust bench:serve:octane
	```

	`bench:serve:php` runs PHP-FPM and nginx with `$BENCH_DIR` as their working folder and prefix. The socket path `run/php-fpm.sock` is relative, because a long absolute path breaks the 108-byte limit on Unix socket paths. Set `RUST_BIN` to bench another binary, such as the musl build.

6. Get one session cookie from each server. Then read the asset version from the page object:

	```sh
	curl -s -c cookies-18081.txt http://127.0.0.1:18081/about | grep -o '"version":"[^"]*"'
	```

7. Run one 10-second measurement and save the JSON. Send `Cookie: <name>=<value>` from the cookie file. For the Octane comparison, add `-H 'Accept-Encoding: identity'` on every side:

	```sh
	pnpm --filter @inertia-solid/example-laravel-rust -s bench:oha -c 50 \
		-H "Cookie: laravel_session=..." -H 'X-Inertia: true' -H 'X-Inertia-Version: <version>' \
		http://127.0.0.1:18081/books > run.json
	```

	`bench:oha` runs `taskset -c 2,3 oha --no-tui --output-format json -w -z 10s`. Set `BENCH_DURATION` to change the length. Read `summary.requestsPerSec`, `latencyPercentiles`, `statusCodeDistribution`, and `errorDistribution` from the JSON.

8. Stop every server:

	```sh
	pnpm --filter @inertia-solid/example-laravel-rust bench:stop:php
	pnpm --filter @inertia-solid/example-laravel-rust bench:stop:rust
	pnpm --filter @inertia-solid/example-laravel-rust bench:stop:octane
	```
