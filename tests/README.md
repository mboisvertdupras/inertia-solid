# Conformance suite

This folder holds Inertia's own Playwright suite and Express test server, copied from upstream at a pinned commit. The suite runs against `@inertia-solid/solid` (`packages/solid`) through the Solid test app in `packages/solid/test-app`. That app is a page-for-page port of upstream's `packages/react/test-app`.

## Pin

| | |
| --- | --- |
| Repository | https://github.com/inertiajs/inertia |
| Tag | `v3.11.0` |
| Annotated tag object | `5ad134fcc85bd9d110c0013b4598d49f5366dc56` |
| Commit | `f3125577a9e5a5a8bcdecffefc2e6577282f7868` |
| `@inertiajs/core` | `3.11.0` from npm, exact |
| `@inertiajs/vite` | `3.11.0` from npm, exact (test app only) |

## Files copied from the pin

The following files are copied byte for byte unless the edits table below lists them:

- `tests/*.spec.ts` (all 64 spec files) and `tests/support.ts`
- `tests/app/server.js`, `tests/app/helpers.js`, `tests/app/eloquent.js`, `tests/app/server-status.js`, `tests/app/ssr.js`, `tests/app/package.json`
- `playwright.config.ts`
- `playwright.js`

Root `package.json` and `pnpm-workspace.yaml` are written for this repo, not copied. The root scripts `test` and `test:ssr` replace upstream's per-adapter `test:react`, `test:ssr:react` and the other per-adapter scripts.

### Edits to copied files

Each edit makes `solid` the only valid and default `PACKAGE`, with the app on port 13721 and ssr-auto on port 13722. The SSR server keeps upstream's port 13714. The `vue3`, `react` and `svelte` port entries stay in place but are unreachable, because each `adapters` list accepts only `solid`.

| File | Edit |
| --- | --- |
| `playwright.config.ts` | `PACKAGE?: 'vue3' \| 'react' \| 'svelte'` becomes `PACKAGE?: 'solid'`. The default `'vue3'` becomes `'solid'`. `adapterPorts` gains `solid: 13721`. `ssrAutoPorts` gains `solid: 13722`. `adapters` becomes `['solid']`. |
| `tests/app/server.js` | `adapters` becomes `['solid']`. `adapterPorts` gains `solid: 13721`. The asset route's `res.sendFile` gets `{ dotfiles: 'allow' }`, because Express answers 404 for any path with a dot-directory in it, and this repo's worktrees live under `.worktrees/`. |
| `tests/app/helpers.js` | The `PACKAGE` default `'vue3'` becomes `'solid'`. |
| `tests/app/ssr.js` | `SSR_AUTO_PORTS` gains `solid: 13722`. The `PACKAGE` default `'vue3'` becomes `'solid'`. |
| `tests/ssr.spec.ts` | `SSR_AUTO_PORTS` gains `solid: 13722`. The `PACKAGE` default `'vue3'` becomes `'solid'`. |

To see the exact diff, run the following command, with `$UPSTREAM` set to a checkout of the pin:

```sh
for f in playwright.config.ts tests/app/server.js tests/app/helpers.js tests/app/ssr.js tests/ssr.spec.ts; do
	diff -u "$UPSTREAM/$f" "$f"
done
```

No other spec file is edited. Specs that branch on `process.env.PACKAGE` keep their upstream branches. Under `PACKAGE=solid`, the tests guarded by `PACKAGE !== 'react'`, `!== 'vue3'` or `!== 'svelte'` report as skipped. These tests live in `svelte.spec.ts`, `plugin.spec.ts`, `use-page.spec.ts`, and parts of `configure-inertia-app.spec.ts`, `default-layout.spec.ts`, `form-component.spec.ts`, `form-helper.spec.ts`, `manual-visits.spec.ts` and `pages.spec.ts`.

### Known coverage gap: React-only tests

The following 11 tests are guarded by `PACKAGE !== 'react'`, so they skip under `PACKAGE=solid`. Nothing else in the suite covers what they check. The Solid adapter needs its own checks for whichever of these behaviours it keeps.

| Guard | Tests | What they cover |
| --- | --- | --- |
| `configure-inertia-app.spec.ts:58` | it wraps the app in StrictMode when enabled | the `strictMode` option of `createInertiaApp`. Solid has no StrictMode, and the Solid adapter drops the option. |
| `configure-inertia-app.spec.ts:67` | it does not wrap the app in StrictMode by default | the same option, off by default |
| `default-layout.spec.ts:40` | it supports anonymous arrow functions as layout components | a default `layout` given as an inline arrow component |
| `form-component.spec.ts:1629` | it preserves the internal state of child components | `<Form>` keeps child component state across a submit |
| `form-helper.spec.ts:70` | submits latest data when functional setData and post are called synchronously; submits latest data when two synchronous setData calls precede post; submits latest data when setData and post are called synchronously with rememberKey | `useForm` reads the latest `setData` result when `post` runs in the same tick |
| `form-helper.spec.ts:1124` | it re-renders the component when setData is called programmatically; setDefaults callback in useEffect executes once per change | `setData` re-renders the component, and a `setDefaults` call inside an effect runs once per change |
| `pages.spec.ts:94` | can have a persistent layout (array of components); can have a persistent layout (function declaration component) | persistent layouts given as an array, or as a function declaration |

### Expected failure: Reserved Keys

`form-helper.spec.ts` "Reserved Keys" (line 1236) is skipped only for `react`, so it runs under `PACKAGE=solid`. It cannot pass with a React-shaped form. The test visits `/form-helper/reserved-keys` and expects a `[Inertia] useForm()` console error for a field named `progress`. Upstream has that page only in the vue3 and svelte test apps. Those adapters put form fields directly on the form object, so a field named like a form member clashes with it. React keeps form data under `form.data`, so that clash cannot happen. The Solid adapter's `useForm` follows the React shape, so the Solid test app has no such page either. Count this test as an expected failure, not as an adapter bug.

### Excluded

- `tests/core/*.test.ts` is not copied. These five files unit-test core internals by importing `../../packages/core/src/*`, which this repo does not contain because core comes from npm. They never touch an adapter.
- No spec file is excluded. Every one of the 64 spec files at the pin runs. `ssr.spec.ts` runs only with `SSR=true`, as upstream's `playwright.config.ts` decides, and every other spec runs only without it.
- `vite-plugin.spec.ts` runs. `@inertiajs/vite` has no built-in Solid support, but it accepts custom frameworks through its `frameworks` option. `packages/solid/test-app/solidFramework.ts` registers `@inertia-solid/solid` with it.

## Run the suite

Only Chromium is installed on the build box. Use `--project=chromium` and at most two workers. Install with `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` so that Playwright reuses the cached browser. `@playwright/test` is pinned to `1.65.1`, which uses `chromium-1255`. Upstream pins `1.58.2`. This repo uses the newer version because that is the Chromium build cached on the box. The spec files are the same with either version.

```sh
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 pnpm install

# Client mode. The web server builds the test app and starts tests/app/server.js on port 13721.
PACKAGE=solid pnpm exec playwright test --project=chromium --workers=2

# SSR mode. This also builds dist/ssr.js and dist/ssr-auto.js and starts them on ports 13714 and 13722.
PACKAGE=solid SSR=true pnpm exec playwright test --project=chromium --workers=2
```

The root scripts run the same two commands. `pnpm test` runs `PACKAGE=solid node playwright.js --workers=2`. Upstream's `playwright.js` adds `--project chromium` and passes every other argument through to `playwright test`. `pnpm test:ssr` runs `PACKAGE=solid SSR=true playwright test --project=chromium --workers=2`. Outside CI, Playwright reuses a server that is already listening on a port. Stop any stale `tests/app` or SSR server before a run.

Build the test app without the suite:

```sh
cd packages/solid/test-app
pnpm build && pnpm build:ssr && pnpm build:ssr-auto
```

## Results

The first conformance run was recorded at commit `e2b12ce63be0e1e7a7ed6c1486c1500bc5143e24` on 2026-11-29. It used Chromium headless shell 1255 and `@playwright/test` 1.65.1. The adapter was empty, as described above.

### Client mode

Command (equivalent to `pnpm test`), run in 57.6 minutes:

```sh
PACKAGE=solid npx playwright test --project=chromium --workers=2 --reporter=dot,json
```

| Outcome | Tests |
| --- | --- |
| Total | 1200, in 63 spec files. The config leaves out `ssr.spec.ts` outside SSR mode. |
| Passed | 2 |
| Failed | 1147 |
| Skipped | 35 |
| Did not run | 16 |

Playwright's JSON stats count "did not run" together with "skipped": `expected 2, unexpected 1147, skipped 51, flaky 0`.

The 35 skipped tests come from static `test.skip` guards. Each guard is in upstream's spec file, unchanged:

- `configure-inertia-app.spec.ts`, 2 tests: React-only StrictMode tests (`PACKAGE !== 'react'`).
- `default-layout.spec.ts`, 1 test: React-only anonymous arrow layout (`PACKAGE !== 'react'`).
- `form-component.spec.ts`, 1 test: React-only child state test (`PACKAGE !== 'react'`).
- `form-helper.spec.ts`, 11 tests: 5 React-only tests (`PACKAGE !== 'react'`, lines 70 and 1124) and 6 Vue Options API tests (`PACKAGE !== 'vue3'`, line 1159).
- `history-quota.spec.ts`, 4 tests: WebKit-only quota limit (`browserName !== 'webkit'`).
- `links.spec.ts`, 2 tests: two back-button scroll-region tests that upstream disables unconditionally with `test.skip(...)`.
- `manual-visits.spec.ts`, 1 test: Vue 3 specific test (`PACKAGE !== 'vue3'`).
- `pages.spec.ts`, 2 tests: React-only persistent layout tests (`PACKAGE !== 'react'`).
- `plugin.spec.ts`, 4 tests: Vue-only `$page` helper (`PACKAGE !== 'vue3'`).
- `prefetch.spec.ts`, 1 test: the SWR test with two `cacheFor` values, which upstream disables unconditionally.
- `svelte.spec.ts`, 1 test: Svelte-only test (`PACKAGE !== 'svelte'`).
- `use-page.spec.ts`, 5 tests: Vue and Svelte only (`PACKAGE !== 'vue3' && PACKAGE !== 'svelte'`).

The 16 tests that did not run are in `optimistic.spec.ts` (14) and `optimistic-rollback.spec.ts` (2). Both files use `test.describe.configure({ mode: 'serial' })`, so a serial block stops after its first failing test.

Both passing tests pass vacuously. They are the two cases of the parameterized test at `poll.spec.ts:271`: "it applies throttle to a poll that starts while the page is hidden" and "it applies pause to a poll that starts while the page is hidden". Each asserts an upper bound on poll requests, `<= max`, with `max` set to 2 and 0. With an empty adapter nothing polls, so 0 requests meets the bound. The tests become meaningful once `usePoll` is implemented.

### SSR mode

Command (equivalent to `pnpm test:ssr`):

```sh
PACKAGE=solid SSR=true npx playwright test --project=chromium --workers=2
```

The SSR config matches `ssr.spec.ts` only, so this run is that one file. It has 29 tests. At b7771ee (slice 3i) 27 pass, none fail and 2 skip. The 2 skips are the upstream guard that runs a test only when `SVELTE_ASYNC` is set (`ssr.spec.ts:385` and `:396`). At the empty-adapter commit no test ran, because the `webServer` step failed on `Error: not implemented: createInertiaApp`.

## Re-sync to a newer Inertia commit

The following steps move the pin from the current commit (`OLD`) to a new one (`NEW`):

1. Check out upstream at the new commit:

	```sh
	git clone https://github.com/inertiajs/inertia.git /tmp/inertia-upstream
	cd /tmp/inertia-upstream
	git checkout NEW
	export UPSTREAM=/tmp/inertia-upstream
	```

2. List what changed in the copied files and in the React test app:

	```sh
	git -C "$UPSTREAM" diff --stat OLD NEW -- tests playwright.config.ts playwright.js packages/react/test-app
	git -C "$UPSTREAM" diff --name-status -M OLD NEW -- tests playwright.config.ts playwright.js packages/react/test-app
	```

	In the `--name-status` output, `A` marks an added file, `M` a modified file, `D` a deleted file and `R` a renamed file. A rename line gives the old path and then the new path.

3. From the root of this repo, compare the copied tree with the new upstream tree:

	```sh
	diff -r -x core -x node_modules "$UPSTREAM/tests" tests
	diff -u "$UPSTREAM/playwright.config.ts" playwright.config.ts
	diff "$UPSTREAM/playwright.js" playwright.js
	```

	The only expected differences are this `README.md` and the five edited files listed above. Four of the five are under `tests/`, and the fifth is `playwright.config.ts`.

4. Copy the new files over:

	```sh
	cp "$UPSTREAM"/tests/*.spec.ts "$UPSTREAM"/tests/support.ts tests/
	cp "$UPSTREAM"/tests/app/*.js "$UPSTREAM"/tests/app/package.json tests/app/
	cp "$UPSTREAM"/playwright.config.ts "$UPSTREAM"/playwright.js .
	```

	`cp` does not remove files that upstream deleted or renamed. Remove the old path of every `D` and `R` entry:

	```sh
	git -C "$UPSTREAM" diff --name-status -M OLD NEW -- tests playwright.config.ts playwright.js \
		| awk '$1 ~ /^[DR]/ { print $2 }' | grep -v '^tests/core/' | xargs -r git rm --ignore-unmatch
	```

5. Re-apply the edits from the edits table to the five edited files. Check each new `adapters` list, port map and `PACKAGE` default with `grep -n "PACKAGE\|adapters\|1371" playwright.config.ts tests/app/*.js tests/ssr.spec.ts`.
6. Add any new spec file to the list in this README. Exclude a spec only with a written reason.
7. Port each changed React test-app file to the same path under `packages/solid/test-app`:

	```sh
	git -C "$UPSTREAM" diff OLD NEW -- packages/react/test-app
	```

	Remove the Solid counterpart of every React test-app file that upstream deleted or renamed. For a rename, port the file again at its new path.

	```sh
	git -C "$UPSTREAM" diff --name-status -M OLD NEW -- packages/react/test-app \
		| awk '$1 ~ /^[DR]/ { print $2 }' \
		| sed 's|^packages/react/test-app/|packages/solid/test-app/|' \
		| xargs -r git rm --ignore-unmatch
	```

	Follow the conventions in `packages/solid/test-app/README.md`. The test-app files are written by hand. No script generates them.

8. Bump `@inertiajs/core` and `@inertiajs/vite` to the new release in `packages/solid/package.json` and `packages/solid/test-app/package.json`. Then run `pnpm install`.
9. Update the pin table in this README.
10. Run the checks and the suite:

	```sh
	pnpm typecheck && pnpm lint
	pnpm build:test-app
	PACKAGE=solid pnpm exec playwright test --project=chromium --workers=2
	```

11. Record the new counts under **Results**.
