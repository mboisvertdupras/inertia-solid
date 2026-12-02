import { Head, Link } from '@inertia-solid/solid'
import { Show } from 'solid-js'
import { Alert } from '~/components/ui/alert'
import { Badge } from '~/components/ui/badge'
import { Card, CardContent } from '~/components/ui/card'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '~/components/ui/table'
import benchmark from '../benchmark.json'

type Side = 'php' | 'rust' | 'octane'

interface Stat {
  rps: { median: number; min: number; max: number }
  p50Ms: number
  p99Ms: number
}

interface Cell {
  page: string
  visit: string
  concurrency: number
  results: Partial<Record<Side, Stat>>
}

const cells = benchmark.cells as Cell[]
const octaneCells = benchmark.octaneCells as Cell[]

const sideInfo: Record<Side, { name: string; short: string; fill: string }> = {
  php: { name: 'PHP-FPM', short: 'PHP-FPM', fill: 'bg-indigo-500' },
  octane: { name: 'Octane', short: 'Octane', fill: 'bg-teal-600' },
  rust: { name: 'Laravel for Rust', short: 'Rust', fill: 'bg-orange-600' },
}

const visitName = (visit: string) => (visit === 'inertia' ? 'Inertia visit' : 'Full HTML load')
const n = (value: number) => value.toLocaleString('en-US')
const times = (value: number) => `${value.toFixed(1)}×`
const stat = (cell: Cell, side: Side) => cell.results[side]!

const at50 = cells.filter((cell) => cell.concurrency === 50)
const ratios = cells.map((cell) => stat(cell, 'rust').rps.median / stat(cell, 'php').rps.median)
const lowestRatio = Math.min(...ratios)
const highestRatio = Math.max(...ratios)

const hero = at50.find((cell) => cell.page === '/books' && cell.visit === 'inertia')!

const livePages = [
  { href: '/', text: 'Link navigation and a flash message sent by a button.' },
  { href: '/about', text: 'What the example is built from.' },
  { href: '/me', text: 'Shared props: the signed-in user, the page URL and component.' },
  { href: '/contact', text: 'A form with validation errors and a flash on success.' },
  { href: '/books', text: 'Rows from SQLite, deferred stats and a partial reload.' },
]

const code = 'rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em]'
const h2 = 'text-xl font-semibold tracking-tight text-balance sm:text-2xl'
const sub = 'max-w-2xl text-sm text-muted-foreground'

function Chart(props: { rows: Cell[]; sides: Side[]; against: Side; caption: string }) {
  const top = Math.max(...props.rows.flatMap((cell) => props.sides.map((side) => stat(cell, side).rps.max))) * 1.04
  const pct = (value: number) => `${(value / top) * 100}%`

  return (
    <div class="divide-y border-y" role="img" aria-label={props.caption}>
      {props.rows.map((cell) => (
        <div class="grid gap-3 py-5 lg:grid-cols-[11rem_1fr] lg:gap-8">
          <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1 lg:flex-col lg:gap-1">
            <span class="font-mono font-semibold">{cell.page}</span>
            <span class="text-sm text-muted-foreground">{visitName(cell.visit)}</span>
            <span class="ml-auto text-2xl font-semibold tracking-tight text-orange-700 lg:ml-0 lg:mt-2">
              {times(stat(cell, 'rust').rps.median / stat(cell, props.against).rps.median)}
              <small class="ml-1.5 font-mono text-[0.6875rem] font-normal tracking-normal text-muted-foreground lg:ml-0 lg:block">
                Rust vs {sideInfo[props.against].short}
              </small>
            </span>
          </div>
          <div class="flex flex-col gap-2">
            {props.sides.map((side) => {
              const { rps } = stat(cell, side)
              return (
                <div class="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 lg:grid-cols-[5.2rem_1fr_13rem]">
                  <span class="order-1 font-mono text-xs text-muted-foreground lg:order-none">
                    {sideInfo[side].short}
                  </span>
                  <div class="relative order-3 col-span-2 h-6 bg-[repeating-linear-gradient(90deg,transparent_0_calc(25%_-_1px),var(--border)_calc(25%_-_1px)_25%)] lg:order-none lg:col-span-1">
                    <div class={`absolute inset-y-0 left-0 ${sideInfo[side].fill}`} style={{ width: pct(rps.median) }} />
                    <div
                      class="absolute top-1/2 h-0 border-t-2 border-foreground before:absolute before:-top-[0.42rem] before:left-0 before:h-[0.84rem] before:border-l-2 before:border-foreground after:absolute after:-top-[0.42rem] after:right-0 after:h-[0.84rem] after:border-l-2 after:border-foreground"
                      style={{ left: pct(rps.min), width: `calc(${pct(rps.max)} - ${pct(rps.min)})` }}
                    />
                  </div>
                  <span class="order-2 text-right font-mono text-[0.8125rem] whitespace-nowrap tabular-nums lg:order-none">
                    <b class="text-[0.9375rem]">{n(rps.median)}</b>{' '}
                    <span class="text-muted-foreground">
                      rps · {n(rps.min)}–{n(rps.max)}
                    </span>
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

function Legend(props: { sides: Side[] }) {
  return (
    <ul class="flex flex-wrap gap-x-6 gap-y-1.5 font-mono text-[0.8125rem]">
      {props.sides.map((side) => (
        <li class="flex items-center gap-2">
          <span class={`size-3 rounded-xs ${sideInfo[side].fill}`} />
          {sideInfo[side].name}
        </li>
      ))}
      <li class="flex items-center gap-2">
        <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden="true">
          <path d="M1 1v10M25 1v10M1 6h24" stroke="currentColor" stroke-width="2" fill="none" />
        </svg>
        slowest to fastest of 5 runs
      </li>
    </ul>
  )
}

export default function Demo() {
  return (
    <div class="space-y-14">
      <Head title="Solid 2.0 on Laravel for Rust" />

      <header class="space-y-5">
        <div class="flex flex-wrap items-center gap-2">
          <Badge variant="outline">inertia-solid / examples / laravel-rust</Badge>
          <Badge variant="secondary">solid-js 2.0.4</Badge>
          <Badge variant="secondary">@inertiajs/core 3.11.0</Badge>
          <Badge variant="secondary">Laravel for Rust 0.x beta</Badge>
        </div>
        <p class="font-mono text-xs tracking-wide text-orange-700 uppercase">Adapter check, served by one Rust binary</p>
        <h1 class="max-w-3xl text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
          Solid 2.0 + Inertia v3 on Laravel for Rust, <span class="text-muted-foreground">with our own adapter</span>
        </h1>
        <p class="max-w-2xl text-lg text-muted-foreground text-pretty">
          These are the same Solid pages and the same <code class={code}>@inertia-solid/solid</code> adapter as the PHP
          Laravel example, with no changes. A Laravel for Rust binary serves them instead of PHP. The pages linked at the
          bottom are running now, and the charts show how the two servers compared when measured.
        </p>
      </header>

      <Show when={benchmark.provisional}>
        <Alert role="note" class="items-start sm:grid-cols-[auto_1fr] sm:gap-x-4">
          <Badge class="w-fit">Provisional</Badge>
          <p>{benchmark.provisionalReason} Treat every number here as a first measurement.</p>
        </Alert>
      </Show>

      <section aria-label="One result at 50 connections" class="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent class="space-y-1.5">
            <p class="font-mono text-xs tracking-wide text-muted-foreground uppercase">PHP-FPM, /books as an Inertia visit</p>
            <p class="text-4xl font-semibold tracking-tight tabular-nums">
              {n(stat(hero, 'php').rps.median)} <small class="text-base font-normal text-muted-foreground">rps</small>
            </p>
            <p class="text-sm text-muted-foreground">Median latency {stat(hero, 'php').p50Ms} ms at 50 connections.</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent class="space-y-1.5">
            <p class="font-mono text-xs tracking-wide text-muted-foreground uppercase">Laravel for Rust, same page</p>
            <p class="text-4xl font-semibold tracking-tight tabular-nums">
              <span class="text-orange-700">{n(stat(hero, 'rust').rps.median)}</span>{' '}
              <small class="text-base font-normal text-muted-foreground">rps</small>
            </p>
            <p class="text-sm text-muted-foreground">Median latency {stat(hero, 'rust').p50Ms} ms.</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent class="space-y-1.5">
            <p class="font-mono text-xs tracking-wide text-muted-foreground uppercase">Across all 12 cells</p>
            <p class="text-4xl font-semibold tracking-tight tabular-nums">
              {times(lowestRatio)}–{times(highestRatio)}
            </p>
            <p class="text-sm text-muted-foreground">
              Rust requests per second over PHP-FPM, by median. Two busier batches gave 4.2×–6.7×.
            </p>
          </CardContent>
        </Card>
      </section>

      <section class="space-y-4">
        <h2 class={h2}>Requests per second at 50 concurrent connections</h2>
        <p class={sub}>
          Higher is better. The bar is the median of 5 runs, and the whisker spans the slowest and fastest run.
        </p>
        <p class="border-l-2 border-foreground bg-muted/50 px-4 py-2.5 font-mono text-[0.8125rem] leading-relaxed">
          Method: oha 1.17.0, 10 s per run, each server pinned to 2 cores and the load generator on the other 2, 5
          alternating runs per side, median with min–max range.
        </p>
        <Legend sides={['php', 'rust']} />
        <Chart
          rows={at50}
          sides={['php', 'rust']}
          against="php"
          caption="Requests per second at 50 connections, PHP-FPM against Laravel for Rust"
        />
      </section>

      <section class="space-y-4">
        <h2 class={h2}>Octane with FrankenPHP, from a later batch</h2>
        <p class={sub}>
          Octane ran in a separate batch with all three servers alternating, while the machine was busier. Compare the
          bars inside this chart, not with the chart above.
        </p>
        <Legend sides={['php', 'octane', 'rust']} />
        <Chart
          rows={octaneCells}
          sides={['php', 'octane', 'rust']}
          against="octane"
          caption="Requests per second at 50 connections, PHP-FPM, Octane and Laravel for Rust"
        />
      </section>

      <section class="space-y-4">
        <h2 class={h2}>All main results</h2>
        <p class={sub}>
          Throughput is the median with its range underneath. Latencies are medians across runs. Narrow screens hide the
          latency columns.
        </p>
        <Card>
          <CardContent class="px-2 sm:px-(--card-spacing)">
            <div tabindex="0" role="region" aria-label="Full results table" class="w-full overflow-x-auto">
              <table class="w-full caption-bottom text-xs tabular-nums sm:text-sm [&_td]:px-1.5 [&_th]:px-1.5 [&_th]:whitespace-normal sm:[&_td]:px-2 sm:[&_th]:px-2">
                <TableHeader>
                  <TableRow class="hover:bg-transparent">
                    <TableHead>Page</TableHead>
                    <TableHead>Visit</TableHead>
                    <TableHead class="text-right">c</TableHead>
                    <TableHead class="text-right">PHP-FPM rps</TableHead>
                    <TableHead class="text-right">Rust rps</TableHead>
                    <TableHead class="text-right">Rust / PHP</TableHead>
                    <TableHead class="hidden text-right md:table-cell">p50 ms PHP · Rust</TableHead>
                    <TableHead class="hidden text-right md:table-cell">p99 ms PHP · Rust</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cells.map((cell) => {
                    const php = stat(cell, 'php')
                    const rust = stat(cell, 'rust')

                    return (
                      <TableRow class={cell.concurrency === 50 ? 'bg-muted/60' : undefined}>
                        <TableCell class="font-mono font-semibold">{cell.page}</TableCell>
                        <TableCell>{cell.visit === 'inertia' ? 'Inertia' : 'HTML'}</TableCell>
                        <TableCell class="text-right">{cell.concurrency}</TableCell>
                        <TableCell class="text-right">
                          {n(php.rps.median)}
                          <br />
                          <small class="text-muted-foreground">
                            {n(php.rps.min)}–{n(php.rps.max)}
                          </small>
                        </TableCell>
                        <TableCell class="text-right">
                          {n(rust.rps.median)}
                          <br />
                          <small class="text-muted-foreground">
                            {n(rust.rps.min)}–{n(rust.rps.max)}
                          </small>
                        </TableCell>
                        <TableCell class="text-right font-semibold text-orange-700">
                          {times(rust.rps.median / php.rps.median)}
                        </TableCell>
                        <TableCell class="hidden text-right md:table-cell">
                          {php.p50Ms} · {rust.p50Ms}
                        </TableCell>
                        <TableCell class="hidden text-right md:table-cell">
                          {php.p99Ms} · {rust.p99Ms}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </table>
            </div>
          </CardContent>
        </Card>
        <dl class="grid gap-4 md:grid-cols-3">
          {benchmark.sides.map((side) => (
            <div class="border-t pt-3">
              <dt class="flex items-center gap-2 font-semibold">
                <span class={`size-3 rounded-xs ${sideInfo[side.id as Side].fill}`} />
                {side.label}
              </dt>
              <dd class="mt-1 text-sm text-muted-foreground">{side.detail}</dd>
            </div>
          ))}
        </dl>
        <p class="max-w-2xl text-[0.9375rem]">
          This is one {benchmark.machine.cores}-core shared virtual machine ({benchmark.machine.cpu}), not production
          hardware. Compare numbers within one table: the absolute numbers moved with the load on the machine, and in two
          busier batches Rust's lead over PHP-FPM fell to 4.2×–6.7×. The full write-up, with the caveats and the
          cookieless-session case where the gap narrows, is <code class={code}>BENCHMARK.md</code> in this example.
        </p>
      </section>

      <section class="space-y-4">
        <h2 class={h2}>Open the live pages</h2>
        <p class={sub}>Each link is the adapter's Link, so the visit happens in the browser without a reload.</p>
        <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {livePages.map((entry) => (
            <li>
              <Link
                href={entry.href}
                class="block h-full rounded-xl bg-card p-4 ring-1 ring-foreground/10 transition-colors motion-reduce:transition-none hover:bg-muted/60"
              >
                <span class="block font-mono font-semibold after:text-orange-700 after:content-['_→']">{entry.href}</span>
                <span class="mt-1 block text-sm text-muted-foreground">{entry.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <footer class="border-t pt-5 font-mono text-xs leading-relaxed text-muted-foreground">
        Measured {benchmark.measuredAt.slice(0, 10)} at commit {benchmark.commit} · {benchmark.tool.name}{' '}
        {benchmark.tool.version} · server on cores {benchmark.machine.serverCores}, load on cores{' '}
        {benchmark.machine.loadCores} · kernel {benchmark.machine.kernel}
      </footer>
    </div>
  )
}
