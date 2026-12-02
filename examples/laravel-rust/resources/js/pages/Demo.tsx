import { Head, Link } from '@inertia-solid/solid'
import type { JSX } from '@solidjs/web'
import { Show, onSettled } from 'solid-js'
import benchmark from '../benchmark.json'
import styles from '../demo.module.css'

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

const sideInfo: Record<Side, { name: string; short: string; fill: string; swatch: string }> = {
  php: { name: 'PHP-FPM', short: 'PHP-FPM', fill: styles.fillPhp, swatch: styles.swatchPhp },
  octane: { name: 'Octane', short: 'Octane', fill: styles.fillOctane, swatch: styles.swatchOctane },
  rust: { name: 'Laravel for Rust', short: 'Rust', fill: styles.fillRust, swatch: styles.swatchRust },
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
  { href: '/about', text: 'A plain page with a Head title.' },
  { href: '/me', text: 'Shared props: the signed-in user, the page URL and component.' },
  { href: '/contact', text: 'A form with validation errors and a flash on success.' },
  { href: '/books', text: 'Rows from SQLite, deferred stats and a partial reload.' },
]

/** Renders the page bare, so the shared example layout does not wrap it. */
function BareLayout(props: { children?: JSX.Element }) {
  return props.children
}

function Chart(props: { rows: Cell[]; sides: Side[]; against: Side; caption: string }) {
  const top = Math.max(...props.rows.flatMap((cell) => props.sides.map((side) => stat(cell, side).rps.max))) * 1.04
  const pct = (value: number) => `${(value / top) * 100}%`

  return (
    <div class={styles.chart} role="img" aria-label={props.caption}>
      {props.rows.map((cell, group) => (
        <div class={styles.group}>
          <div class={styles.groupHead}>
            <span class={styles.groupPage}>{cell.page}</span>
            <span class={styles.groupVisit}>{visitName(cell.visit)}</span>
            <span class={styles.ratio}>
              {times(stat(cell, 'rust').rps.median / stat(cell, props.against).rps.median)}
              <small>Rust vs {sideInfo[props.against].short}</small>
            </span>
          </div>
          <div class={styles.bars}>
            {props.sides.map((side, index) => {
              const { rps } = stat(cell, side)
              const delay = `${group * 0.12 + index * 0.08}s`

              return (
                <div class={styles.row} style={{ '--delay': delay }}>
                  <span class={styles.name}>{sideInfo[side].short}</span>
                  <div class={styles.track}>
                    <div class={`${styles.fill} ${sideInfo[side].fill}`} style={{ width: pct(rps.median) }} />
                    <div
                      class={styles.whisker}
                      style={{ left: pct(rps.min), width: `calc(${pct(rps.max)} - ${pct(rps.min)})` }}
                    />
                  </div>
                  <span class={styles.val}>
                    <b>{n(rps.median)}</b> <span>rps · {n(rps.min)}–{n(rps.max)}</span>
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
    <ul class={styles.legend}>
      {props.sides.map((side) => (
        <li>
          <span class={`${styles.swatch} ${sideInfo[side].swatch}`} />
          {sideInfo[side].name}
        </li>
      ))}
      <li>
        <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden="true">
          <path d="M1 1v10M25 1v10M1 6h24" stroke="currentColor" stroke-width="2" fill="none" />
        </svg>
        slowest to fastest of 5 runs
      </li>
    </ul>
  )
}

export default function Demo() {
  onSettled(() => {
    document.body.classList.add(styles.body)

    return () => document.body.classList.remove(styles.body)
  })

  return (
    <div class={styles.page}>
      <Head title="Solid 2.0 on Laravel for Rust" />
      <div class={styles.wrap}>
        <div class={styles.bar}>
          <span>inertia-solid / examples / laravel-rust</span>
          <span class={styles.versions}>solid-js 2.0.4 · @inertiajs/core 3.11.0 · Laravel for Rust 0.x beta</span>
        </div>

        <header class={styles.hero}>
          <p class={styles.kicker}>Adapter check, served by one Rust binary</p>
          <h1 class={styles.title}>
            Solid 2.0 + Inertia v3 on Laravel for Rust, <em>with our own adapter</em>
          </h1>
          <p class={styles.lede}>
            These are the same Solid pages and the same <code>@inertia-solid/solid</code> adapter as the PHP Laravel
            example, with no changes. A Laravel for Rust binary serves them instead of PHP. The pages linked at the bottom
            are running now, and the charts show how the two servers compared when measured.
          </p>
        </header>

        <Show when={benchmark.provisional}>
          <aside class={styles.provisional} role="note">
            <span class={styles.badge}>Provisional</span>
            <p>{benchmark.provisionalReason} Treat every number here as a first measurement.</p>
          </aside>
        </Show>

        <section class={styles.figures} aria-label="One result at 50 connections">
          <div class={styles.figure}>
            <p class={styles.figLabel}>PHP-FPM, /books as an Inertia visit</p>
            <p class={styles.figValue}>
              {n(stat(hero, 'php').rps.median)} <small>rps</small>
            </p>
            <p class={styles.figNote}>Median latency {stat(hero, 'php').p50Ms} ms at 50 connections.</p>
          </div>
          <div class={styles.figure}>
            <p class={styles.figLabel}>Laravel for Rust, same page</p>
            <p class={styles.figValue}>
              <span class={styles.rust}>{n(stat(hero, 'rust').rps.median)}</span> <small>rps</small>
            </p>
            <p class={styles.figNote}>Median latency {stat(hero, 'rust').p50Ms} ms.</p>
          </div>
          <div class={styles.figure}>
            <p class={styles.figLabel}>Across all 12 cells</p>
            <p class={styles.figValue}>
              {times(lowestRatio)}–{times(highestRatio)}
            </p>
            <p class={styles.figNote}>
              Rust requests per second over PHP-FPM, by median. Two busier batches gave 4.2×–6.7×.
            </p>
          </div>
        </section>

        <section class={styles.section}>
          <h2 class={styles.h2}>Requests per second at 50 concurrent connections</h2>
          <p class={styles.sub}>
            Higher is better. The bar is the median of 5 runs, and the whisker spans the slowest and fastest run.
          </p>
          <p class={styles.method}>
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

        <section class={styles.section}>
          <h2 class={styles.h2}>Octane with FrankenPHP, from a later batch</h2>
          <p class={styles.sub}>
            Octane ran in a separate batch with all three servers alternating, while the machine was busier. Compare
            the bars inside this chart, not with the chart above.
          </p>
          <Legend sides={['php', 'octane', 'rust']} />
          <Chart
            rows={octaneCells}
            sides={['php', 'octane', 'rust']}
            against="octane"
            caption="Requests per second at 50 connections, PHP-FPM, Octane and Laravel for Rust"
          />
        </section>

        <section class={styles.section}>
          <h2 class={styles.h2}>All main results</h2>
          <p class={styles.sub}>
            Throughput is the median with its range underneath. Latencies are medians across runs. Narrow screens
            hide the latency columns.
          </p>
          <div class={styles.scroll} tabindex="0" role="region" aria-label="Full results table">
            <table class={styles.table}>
              <thead>
                <tr>
                  <th>Page</th>
                  <th>Visit</th>
                  <th>c</th>
                  <th>PHP-FPM rps</th>
                  <th>Rust rps</th>
                  <th>Rust / PHP</th>
                  <th>p50 ms PHP · Rust</th>
                  <th>p99 ms PHP · Rust</th>
                </tr>
              </thead>
              <tbody>
                {cells.map((cell) => {
                  const php = stat(cell, 'php')
                  const rust = stat(cell, 'rust')

                  return (
                    <tr class={cell.concurrency === 50 ? styles.headline : undefined}>
                      <td>{cell.page}</td>
                      <td>{cell.visit === 'inertia' ? 'Inertia' : 'HTML'}</td>
                      <td>{cell.concurrency}</td>
                      <td>
                        {n(php.rps.median)}
                        <br />
                        <small>
                          {n(php.rps.min)}–{n(php.rps.max)}
                        </small>
                      </td>
                      <td>
                        {n(rust.rps.median)}
                        <br />
                        <small>
                          {n(rust.rps.min)}–{n(rust.rps.max)}
                        </small>
                      </td>
                      <td class={styles.strong}>{times(rust.rps.median / php.rps.median)}</td>
                      <td>
                        {php.p50Ms} · {rust.p50Ms}
                      </td>
                      <td>
                        {php.p99Ms} · {rust.p99Ms}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <dl class={styles.setups}>
            {benchmark.sides.map((side) => (
              <div>
                <dt>
                  <span class={`${styles.swatch} ${sideInfo[side.id as Side].swatch}`} />
                  {side.label}
                </dt>
                <dd>{side.detail}</dd>
              </div>
            ))}
          </dl>
          <p class={styles.note}>
            This is one {benchmark.machine.cores}-core shared virtual machine ({benchmark.machine.cpu}), not production
            hardware. Compare numbers within one table: the absolute numbers moved with the load on the machine, and in two
            busier batches Rust's lead over PHP-FPM fell to 4.2×–6.7×. The
            full write-up, with the caveats and the cookieless-session case where the gap narrows, is{' '}
            <code>BENCHMARK.md</code> in this example.
          </p>
        </section>

        <section class={styles.section}>
          <h2 class={styles.h2}>Open the live pages</h2>
          <p class={styles.sub}>Each link is the adapter's Link, so the visit happens in the browser without a reload.</p>
          <ul class={styles.pages}>
            {livePages.map((entry) => (
              <li>
                <Link href={entry.href}>
                  <span class={styles.pagePath}>{entry.href}</span>
                  <span class={styles.pageDesc}>{entry.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <footer class={styles.foot}>
          Measured {benchmark.measuredAt.slice(0, 10)} at commit {benchmark.commit} · {benchmark.tool.name}{' '}
          {benchmark.tool.version} · server on cores {benchmark.machine.serverCores}, load on cores{' '}
          {benchmark.machine.loadCores} · kernel {benchmark.machine.kernel}
        </footer>
      </div>
    </div>
  )
}

Demo.layout = BareLayout
