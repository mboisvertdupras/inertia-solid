import { Deferred, Head, router } from '@inertia-solid/solid'
import { For } from 'solid-js'

interface Book {
  id: number
  title: string
  author: string
  year: number
}

interface Stats {
  total: number
  earliest: number
  latest: number
}

export default function Books(props: { books: Book[]; stats?: Stats }) {
  return (
    <>
      <Head title="Books" />
      <h1>Books</h1>
      <Deferred data="stats" fallback={<p id="stats-loading">Loading stats…</p>}>
        <p id="stats">
          {props.stats!.total} books, {props.stats!.earliest}–{props.stats!.latest}
        </p>
      </Deferred>
      <button id="reload-books" type="button" onClick={() => router.reload({ only: ['books'] })}>
        Reload books
      </button>
      <table id="books">
        <tbody>
          <For each={props.books} keyed={false}>
            {(book) => (
              <tr>
                <td>{book().title}</td>
                <td>{book().author}</td>
                <td>{book().year}</td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </>
  )
}
