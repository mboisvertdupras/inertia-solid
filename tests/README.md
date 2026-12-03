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

Each edit but one makes `solid` the only valid and default `PACKAGE`, with the app on port 13721 and ssr-auto on port 13722. The SSR server keeps upstream's port 13714. The `vue3`, `react` and `svelte` port entries stay in place but are unreachable, because each `adapters` list accepts only `solid`. The edit to `tests/form-helper.spec.ts` is the exception. It skips a test that cannot apply to Solid.

| File | Edit |
| --- | --- |
| `playwright.config.ts` | `PACKAGE?: 'vue3' \| 'react' \| 'svelte'` becomes `PACKAGE?: 'solid'`. The default `'vue3'` becomes `'solid'`. `adapterPorts` gains `solid: 13721`. `ssrAutoPorts` gains `solid: 13722`. `adapters` becomes `['solid']`. |
| `tests/app/server.js` | `adapters` becomes `['solid']`. `adapterPorts` gains `solid: 13721`. The asset route's `res.sendFile` gets `{ dotfiles: 'allow' }`, because Express answers 404 for any path with a dot-directory in it, and this repo's worktrees live under `.worktrees/`. |
| `tests/app/helpers.js` | The `PACKAGE` default `'vue3'` becomes `'solid'`. |
| `tests/app/ssr.js` | `SSR_AUTO_PORTS` gains `solid: 13722`. The `PACKAGE` default `'vue3'` becomes `'solid'`. |
| `tests/ssr.spec.ts` | `SSR_AUTO_PORTS` gains `solid: 13722`. The `PACKAGE` default `'vue3'` becomes `'solid'`. |
| `tests/form-helper.spec.ts` | The Reserved Keys `test.skip` condition `process.env.PACKAGE === 'react'` becomes `process.env.PACKAGE === 'react' \|\| process.env.PACKAGE === 'solid'`. The reason string stays as upstream wrote it. The test expects the Vue and Svelte error that says form members overwrite data keys with the same name. The Solid form keeps its fields under `form.data`, as React's does, so no field can collide with a member, and the adapter logs no such error. |

To see the exact diff, run the following command, with `$UPSTREAM` set to a checkout of the pin:

```sh
for f in playwright.config.ts tests/app/server.js tests/app/helpers.js tests/app/ssr.js tests/ssr.spec.ts tests/form-helper.spec.ts; do
	diff -u "$UPSTREAM/$f" "$f"
done
```

No other spec file is edited, and the `tests/form-helper.spec.ts` edit changes only the Reserved Keys skip condition. Specs that branch on `process.env.PACKAGE` keep their upstream branches. Under `PACKAGE=solid`, the tests guarded by `PACKAGE !== 'react'`, `!== 'vue3'` or `!== 'svelte'` report as skipped. These tests live in `svelte.spec.ts`, `plugin.spec.ts`, `use-page.spec.ts`, and parts of `configure-inertia-app.spec.ts`, `default-layout.spec.ts`, `form-component.spec.ts`, `form-helper.spec.ts`, `manual-visits.spec.ts` and `pages.spec.ts`.

### Known coverage gap: React-only tests

The following 11 tests are guarded by `PACKAGE !== 'react'`, so they skip under `PACKAGE=solid`. Nothing else in the suite covers what they check. The Solid adapter needs its own checks for whichever of these behaviours it keeps.

| Guard | Tests | What they cover |
| --- | --- | --- |
| `configure-inertia-app.spec.ts:58` | it wraps the app in StrictMode when enabled | the `strictMode` option of `createInertiaApp`. Solid has no StrictMode, and the Solid adapter drops the option. |
| `configure-inertia-app.spec.ts:67` | it does not wrap the app in StrictMode by default | the same option, off by default |
| `default-layout.spec.ts:40` | it supports anonymous arrow functions as layout components | a default `layout` given as an inline arrow component. For a page's own `layout`, `tests/solid-adapter.spec.ts` checks the Solid rule (see "Adapter-own tests"). |
| `form-component.spec.ts:1629` | it preserves the internal state of child components | `<Form>` keeps child component state across a submit |
| `form-helper.spec.ts:70` | submits latest data when functional setData and post are called synchronously; submits latest data when two synchronous setData calls precede post; submits latest data when setData and post are called synchronously with rememberKey | `useForm` reads the latest `setData` result when `post` runs in the same tick |
| `form-helper.spec.ts:1124` | it re-renders the component when setData is called programmatically; setDefaults callback in useEffect executes once per change | `setData` re-renders the component, and a `setDefaults` call inside an effect runs once per change |
| `pages.spec.ts:94` | can have a persistent layout (array of components); can have a persistent layout (function declaration component) | persistent layouts given as an array, or as a function declaration |

### Adapter-own tests

`tests/solid-adapter.spec.ts` is this repo's own file, not a copy from upstream. It checks Solid behaviour that no upstream spec covers, against pages under `packages/solid/test-app/Pages/SolidAdapter/`. Upstream's catch-all route renders them, so `tests/app/server.js` needs no edit. The re-sync `diff -r` lists the file as only in this repo. Client mode therefore runs 1200 upstream tests plus the tests in this file.

| Test | What it covers |
| --- | --- |
| Arrow function layouts | A bare arrow layout whose root is a native element logs an `[Inertia]` warning and the page renders without it. `[ArrowLayout]` renders the layout. This covers the Solid side of the React-only `default-layout.spec.ts:40`. |
| Same-millisecond swaps | Two `router.push` calls without `preserveState` re-create the page twice. The test fixes `Date.now()` with `page.clock.setFixedTime`, so both swaps see the same time. |
| WhenVisible `as` change | After `as` switches the wrapper from `div` to `section`, scrolling the new element into view loads the children. |
| useHttp keeps processing until the latest request ends | The test holds two requests with `page.route` and releases the older one first. `processing` stays true until the newer one ends. |
| useHttp, a 422 whose body is not JSON | The submit rejects with `HttpResponseError` and calls `onHttpException`, not `onNetworkError` or `onError`. `processing` ends false. |
| useHttp, a 3xx the client resolves | A 302 without a `Location`, which Chromium's XHR delivers as a response, rejects with `HttpResponseError` and calls `onHttpException(302)`. The test is skipped on WebKit, because Playwright cannot fulfill a route with a redirect status there. |
| Link and Form `onBeforeUpdate` | A `<Link>` visit and a `<Form>` submit each run their `onBeforeUpdate` callback. |
| Link `cacheFor={0}` | A hover prefetch with `cacheFor={0}` is not cached, so a second hover sends a second prefetch request. |
| usePoll stopped before it settles | A page calls `stop()` in its body on a poll that starts automatically. `polling` reads false, and no poll request goes out. |

`Pages/SolidAdapter/TypeScriptComponents.tsx` has no Playwright test. `pnpm typecheck` checks it, as it checks upstream's `Pages/TypeScript*` pages. It uses a layout with a required prop, `<Link as="button" disabled>` and a `<WhenVisible>` without a `fallback`.

### Excluded

- `tests/core/*.test.ts` is not copied. These five files unit-test core internals by importing `../../packages/core/src/*`, which this repo does not contain because core comes from npm. They never touch an adapter.
- No spec file is excluded. Every one of the 64 spec files at the pin runs. `ssr.spec.ts` runs only with `SSR=true`, as upstream's `playwright.config.ts` decides, and every other spec runs only without it.
- `vite-plugin.spec.ts` runs. `@inertiajs/vite` has no built-in Solid support, but it accepts custom frameworks through its `frameworks` option. `packages/solid/test-app/solidFramework.ts` registers `@inertia-solid/solid` with it.

## Run the suite

Chromium and WebKit are installed on the build box. `@playwright/test` is pinned to `1.65.1`, which uses `chromium-1255` and `webkit-2388`. Upstream pins `1.58.2`. This repo uses the newer version because that is the Chromium build cached on the box. The spec files are the same with either version. Install with `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` so that Playwright reuses the cached browsers.

WebKit was installed with `pnpm exec playwright install webkit`. On this Ubuntu host it also needed `sudo pnpm exec playwright install-deps webkit`, because libgtk-4, GStreamer and libsoup-3 were missing. `playwright.config.ts` already defines upstream's `webkit` project (Desktop Safari, 15 s test timeout), so no config change is needed.

```sh
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 pnpm install

# Client mode. The web server builds the test app and starts tests/app/server.js on port 13721.
PACKAGE=solid pnpm exec playwright test --project=chromium --workers=2
PACKAGE=solid pnpm exec playwright test --project=webkit --workers=2

# SSR mode. This also builds dist/ssr.js and dist/ssr-auto.js and starts them on ports 13714 and 13722.
PACKAGE=solid SSR=true pnpm exec playwright test --project=chromium --workers=2
PACKAGE=solid SSR=true pnpm exec playwright test --project=webkit --workers=2
```

Upstream runs WebKit only on `macos-15` (`.github/workflows/playwright-webkit.yml:12` at the pin). This box runs Linux WebKit, which differs in a few ways that the spec files do not account for. See "Remaining failures" below.

The root scripts run the Chromium commands. `pnpm test` runs `PACKAGE=solid node playwright.js --workers=2`. Upstream's `playwright.js` adds `--project chromium` and passes every other argument through to `playwright test`. `pnpm test:ssr` runs `PACKAGE=solid SSR=true playwright test --project=chromium --workers=2`. `pnpm test:dev` runs `pnpm test` with `NODE_ENV=development`, so Vite builds the test app against Solid's development build. That build keeps checks the production build strips, such as the error for a signal write in a component body. Outside CI, Playwright reuses a server that is already listening on a port. Stop any stale `tests/app` or SSR server before a run.

Build the test app without the suite:

```sh
cd packages/solid/test-app
pnpm build && pnpm build:ssr && pnpm build:ssr-auto
```

## Skipped tests

Every skip comes from a guard in upstream's spec file. Each guard is unchanged except the Reserved Keys guard in `form-helper.spec.ts`. "C" and "W" mark the client-mode Chromium and WebKit runs.

| Guard | Tests | C | W | Why it does not apply to Solid |
| --- | --- | ---: | ---: | --- |
| `configure-inertia-app.spec.ts:58`, `:67`, `PACKAGE !== 'react'` | 2 | 2 | 2 | StrictMode is a React feature. Solid has none, and the adapter drops the `strictMode` option. |
| `default-layout.spec.ts:40`, `PACKAGE !== 'react'` | 1 | 1 | 1 | An inline arrow as a default layout component is a React form. Solid render-function layouts use Vue's and Svelte's `(h, page)` form (`docs/design.md`, D3). |
| `form-component.spec.ts:1629`, `PACKAGE !== 'react'` | 1 | 1 | 1 | It checks that React keeps child state across a re-render. Solid components run once and do not re-render. |
| `form-helper.spec.ts:70`, `PACKAGE !== 'react'` | 3 | 3 | 3 | These pages check that `post` sees a `setData` from the same tick through React's ref beside its batched `setState`. The Solid form reads the store's pending writes with `snapshot` (`packages/solid/src/useFormState.ts:102`). The unguarded tests at `form-helper.spec.ts:37`, `:46` and `:59` check same-tick `setData` and `post` for every adapter, and pass. |
| `form-helper.spec.ts:1124`, `PACKAGE !== 'react'` | 2 | 2 | 2 | It checks component re-renders and a `useEffect` that runs once per change. Solid has neither. |
| `form-helper.spec.ts:1159`, `PACKAGE !== 'vue3'` | 6 | 6 | 6 | The Vue Options API and `v-model`. |
| `form-helper.spec.ts:1236`, `PACKAGE === 'react' \|\| PACKAGE === 'solid'` (edited, see "Edits to copied files") | 1 | 1 | 1 | It checks the Vue and Svelte error for a data key that names a form member. The Solid form keeps its fields under `form.data`, as React's does, so none can collide. |
| `history-quota.spec.ts:10`, `browserName !== 'webkit'` | 4 | 4 | 0 | WebKit's ~64 MB `history.state` limit. Chromium has no such limit, so the 4 tests run only on WebKit, where they pass. |
| `links.spec.ts:578`, `:743`, `test.skip(...)` | 2 | 2 | 2 | Upstream disables both back-button-from-another-website tests for every adapter. |
| `manual-visits.spec.ts:1442`, `PACKAGE !== 'vue3'` | 1 | 1 | 1 | Vue proxies in history state. |
| `pages.spec.ts:94`, `PACKAGE !== 'react'` | 2 | 2 | 2 | React layout forms: an array of components and a function declaration component. |
| `plugin.spec.ts:4`, `PACKAGE !== 'vue3'` | 4 | 4 | 4 | Vue's `$page` global helper. |
| `prefetch.spec.ts:183`, `browserName === 'webkit'` | 1 | 0 | 1 | Upstream skips it on WebKit: "Bug in Playwright + WebKit causing the context menu to stick around". |
| `prefetch.spec.ts:548`, `test.skip(...)` | 1 | 1 | 1 | Upstream disables the SWR test with two `cacheFor` values for every adapter. |
| `svelte.spec.ts:5`, `PACKAGE !== 'svelte'` | 1 | 1 | 1 | Svelte's page store. |
| `use-page.spec.ts:4`, `PACKAGE !== 'vue3' && PACKAGE !== 'svelte'` | 5 | 5 | 5 | Upstream runs these only for Vue and Svelte. React's `usePage` has the same shape as Solid's, and React skips them too. |
| Total | | 36 | 33 | |

The 11 React-only tests are listed again under "Known coverage gap" above.

In SSR mode, on both browsers, 2 of the 29 tests in `ssr.spec.ts` skip. `ssr.spec.ts:385` and `:396` run only when `SVELTE_ASYNC=true`, which turns on Svelte's async compiler option. They test Svelte's top-level `await` in components.

A test in a serial block (`optimistic.spec.ts`, `optimistic-rollback.spec.ts`) that comes after a failing test in the same block does not run. Playwright's JSON reporter counts it as skipped.

## Remaining failures

None of these is an adapter bug. For each one, the failure reproduces without adapter code, also fails for upstream React, or comes from a timing race in the test. The step-4 pull request (#13) summarizes the triage: the scripts that replay each test, the repeat counts and the timelines. The scripts themselves were throwaway and are not in the repo.

| Test | Browsers | Cause |
| --- | --- | --- |
| `links.spec.ts:658` preserve-scroll from a callback | WebKit | Linux WebKit's default font wraps the "Preserve Scroll (Callback)" link onto two lines, and its box starts at x = -7. Before it clicks, Playwright scrolls the link into view, which resets the document's `scrollLeft` from 5 to 0. A copy of the page with no scripts behaves the same. On Chromium the link sits on one line. |
| `manual-visits.spec.ts:760` untracked scroll regions (visit method) | WebKit | Same cause. The "Reset Scroll" link wraps, and hovering it scrolls the document to (0, 0) and the slot from (10, 15) to (76, 0). A copy of the page with no scripts behaves the same. |
| `precognition.spec.ts:559` automatic cancel, both variants | WebKit | The spec's WebKit branch expects macOS WebKit's abort text, `cancelled`. Linux WebKit reports `Load request cancelled`, for a plain `XMLHttpRequest.abort()` and for a `fetch` with `AbortController` alike. The cancel itself works: 1 failed request and 1 response with status 422, as the test expects. |
| `optimistic.spec.ts:124` last server response wins | WebKit, sometimes | A timing race in the test. The fast request answers after 100 ms. When the second click lands later than that, core applies 3, replays the slow update on top (4), then applies the slow answer (5). The test then sees 4 and 5 where it expects 2. It failed in 3 of 15 repeats on WebKit and 0 of 15 on Chromium. It failed in the base WebKit run and passed in the final one. |
| `prefetch.spec.ts:22`, `:59` | WebKit, sometimes | Timing races in the test. In `:22`, the spec does not wait for the `/prefetch/5` mount prefetch before it starts counting requests. Under load, WebKit sends that request up to 39 ms late. In `:59`, a hover that lasts longer than core's 75 ms `hoverDelay` starts a prefetch, and WebKit's hovers lasted 57 to 145 ms. Neither failed in 30 repeats run alone. Both failed in the base WebKit run and passed in the final one. |
| `deferred-props.spec.ts:453` refetch after navigating back | WebKit, under load | A timing race in the test. It expects the "Loading fast prop..." fallback after the page loads, but the server answers the fast prop after 100 ms (`tests/app/server.js:3309`). Replayed from a script, it failed 26 of 120 times on WebKit with 8 busy CPU loops and 2 parallel browsers, and 0 of 210 times on either browser with up to 6 busy loops, so it needs heavy load. The suite failure took 6.6 s, the same as the replayed failures. In each failure the fallback rendered and was replaced before Playwright checked. |
| `infinite-scroll.spec.ts:1263` reverse-mode DOM order | WebKit, under load | A timing race in the test. After the page-3 prepend, core restores the scroll position in a `requestAnimationFrame`. When WebKit's frames are delayed, that restore lands after the test's scroll to the bottom and moves it back, so the end trigger never shows and page 1 is never requested. Replayed from a script, it failed 6 of 90 times on WebKit under CPU load and 0 of 90 times on Chromium and 0 of 30 times on idle WebKit. Solid commits the swap synchronously, as React does with `flushSync`. |
| `deferred-props-cancellation.spec.ts:103` | Chromium | Fails every run on macOS Chromium for Solid and for upstream React (independent run on an idle Mac, Playwright 1.65.1, 10 of 10), and 1 of 48 replays on this Linux box. Under a busy box it failed 10 and 12 of 40 replays with the adapter of `493f0ab`, and 10 and 2 of 40 with the adapter of `12ed652`. A failure shared with upstream React, not adapter-caused. The step-4 triage took it for a timing race. |
| `when-visible.spec.ts:4` | Chromium, once under load | A load timeout in slice 3j's regression run. It passed 45 of 45 when run alone, and it passed in every step-4 run (client Chromium and WebKit). |

### macOS

An independent run on an idle Mac (macOS, Playwright 1.65.1) ran the suite for Solid and for upstream React and Vue. It found two more problems. Neither is an adapter fault.

- Twelve tests that use the QUERY method fail on macOS WebKit with "bad URL", for Solid, React and Vue alike. This is a browser-version issue of Playwright 1.65.1's WebKit on macOS. The run did not name the twelve, so they cannot be pinned exactly. `playwright test --list` finds 14 tests with QUERY in the title: `form-helper.spec.ts:23`, `links.spec.ts:84`, `:152`, `:1072`, `manual-visits.spec.ts:391`, `:467`, `precognition.spec.ts:61` (Form Component and Form Helper), `prefetch.spec.ts:309`, `query-visits.spec.ts:4`, `:39`, `:66`, `:83` and `use-http.spec.ts:219`. `links.spec.ts:1072` only checks that a button renders and sends no QUERY request. The twelve are among the other 13.
- `infinite-scroll.spec.ts:649` is flaky on Chromium, for Solid and for upstream React.

## Results

The rewrite of `Form`, `Link`, `useHttp` and `usePrefetch` was recorded at code head `12ed652` on 2026-11-30, with `--workers=2` because a marketing-os job was running. It adds three tests to `tests/solid-adapter.spec.ts`, so client mode has 1207 tests.

| Mode | Browser | Command | Start | Total | Passed | Failed | Skipped | Flaky | Did not run |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Client | Chromium | `PACKAGE=solid node playwright.js --workers=2 --reporter=json` | 19:57:25 | 1207 | 1171 | 1 | 35 | 0 | 0 |
| SSR | Chromium | `PACKAGE=solid SSR=true pnpm exec playwright test --project=chromium --workers=2 --reporter=json` | 20:05:07 | 29 | 27 | 0 | 2 | 0 | 0 |

The client run took 7.1 minutes. The one failure is `deferred-props-cancellation.spec.ts:103` (see "Remaining failures"). Replayed alone with `--repeat-each=40 --workers=2` on the same box, it passed 30 and 38 of 40 at `12ed652`, and 30 and 28 of 40 with the `packages/solid/src` of `493f0ab`, so the rewrite did not cause it.

The post-close fixes were recorded at code head `6c3ae78` on 2026-11-30, with `--workers=2` because a marketing-os job was running. Client mode now also runs `tests/solid-adapter.spec.ts` (see "Adapter-own tests"), so it has 1204 tests in 64 spec files.

| Mode | Browser | Command | Start | Total | Passed | Failed | Skipped | Flaky | Did not run |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Client | Chromium | `PACKAGE=solid node playwright.js --workers=2 --reporter=json` | 12:36:15 | 1204 | 1169 | 0 | 35 | 0 | 0 |
| SSR | Chromium | `PACKAGE=solid SSR=true pnpm exec playwright test --project=chromium --workers=2 --reporter=json` | 12:45:30 | 29 | 27 | 0 | 2 | 0 | 0 |

The client run took 9.1 minutes and the SSR run 12 seconds. There were no failures. `form-helper.spec.ts:1238` passed, and `deferred-props-cancellation.spec.ts:103` passed on this Linux box. WebKit was run only for the named group at this commit (form-helper, default-layout, layout-props, pages, infinite-scroll, when-visible, solid-adapter: 188 passed, 0 failed, 14 skipped).

The step-4 runs below are kept for reference.

The final step-4 runs were recorded at commit `513253ed99a60edf38d1e01a8f34e118a220ba0f` on 2026-11-30, one run per mode and browser, run one after another with `--workers=2` because a marketing-os job was running on the box. They used `@playwright/test` 1.65.1 with Chromium headless shell 1255 and WebKit 2388.

| Mode | Browser | Command | Start | Total | Passed | Failed | Skipped | Flaky | Did not run |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Client | Chromium | `PACKAGE=solid pnpm exec playwright test --project=chromium --workers=2 --reporter=json` | 02:30:59 | 1200 | 1163 | 2 | 35 | 0 | 0 |
| Client | WebKit | `PACKAGE=solid pnpm exec playwright test --project=webkit --workers=2 --reporter=json` | 02:40:17 | 1200 | 1161 | 7 | 32 | 0 | 0 |
| SSR | Chromium | `PACKAGE=solid SSR=true pnpm exec playwright test --project=chromium --workers=2 --reporter=json` | 02:55:48 | 29 | 27 | 0 | 2 | 0 | 0 |
| SSR | WebKit | `PACKAGE=solid SSR=true pnpm exec playwright test --project=webkit --workers=2 --reporter=json` | 02:56:00 | 29 | 27 | 0 | 2 | 0 | 0 |

Start times are America/Toronto. The client runs took 9.3 and 15.5 minutes, and the SSR runs about 15 seconds each. Client mode has 1200 tests in 63 spec files, because the config leaves out `ssr.spec.ts` outside SSR mode. SSR mode runs `ssr.spec.ts` only.

Failures, each explained under "Remaining failures" above. The exception is `form-helper.spec.ts:1238` (Reserved Keys), which failed because the adapter had no reserved-key check then. It passes since that check was added.

- Client Chromium: `form-helper.spec.ts:1238`, `deferred-props-cancellation.spec.ts:103`.
- Client WebKit: `form-helper.spec.ts:1238`, `links.spec.ts:658`, `manual-visits.spec.ts:760`, `precognition.spec.ts:559` (Form Component and Form Helper), `deferred-props.spec.ts:453`, `infinite-scroll.spec.ts:1263`.
- SSR: none.

Skips, each explained under "Skipped tests" above:

- Client Chromium (35): configure-inertia-app 2, default-layout 1, form-component 1, form-helper 11, history-quota 4, links 2, manual-visits 1, pages 2, plugin 4, prefetch 1, svelte 1, use-page 5.
- Client WebKit (32): the same, without history-quota's 4, and with prefetch 2.
- SSR, both browsers (2): `ssr.spec.ts:385`, `:396`.

`when-visible.spec.ts:4` passed in both final client runs.

### Earlier runs

| Commit | Mode and browser | Total | Passed | Failed | Skipped | Did not run |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `a3c86f5` (step 4 base, exploratory) | client WebKit | 1200 | 1153 | 8 | 32 | 7 |
| `ab57693` (exploratory) | SSR WebKit | 29 | 27 | 0 | 2 | 0 |
| `b7771ee` (slice 3i) | client Chromium | 1200 | 1102 | 63 | 35 | 0 |
| `e2b12ce` (empty adapter) | client Chromium | 1200 | 2 | 1147 | 35 | 16 |

The base WebKit run's 8 failures were `form-helper.spec.ts:1238`, `links.spec.ts:658`, `manual-visits.spec.ts:760`, `optimistic.spec.ts:124`, `precognition.spec.ts:559` (2) and `prefetch.spec.ts:22` and `:59`. Its 7 tests that did not run are the rest of `optimistic.spec.ts`'s serial block after `:124`, counted as skipped by the JSON reporter. At the empty-adapter commit, the 2 passes were the vacuous upper bounds of `poll.spec.ts:271`, and in SSR mode no test ran because the `webServer` step failed on `Error: not implemented: createInertiaApp`.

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

	The only expected differences are this `README.md` and the six edited files listed above. Five of the six are under `tests/`, and the sixth is `playwright.config.ts`.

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

5. Re-apply the edits from the edits table to the six edited files. Check each new `adapters` list, port map and `PACKAGE` default with `grep -n "PACKAGE\|adapters\|1371" playwright.config.ts tests/app/*.js tests/ssr.spec.ts`.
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
