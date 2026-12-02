import { Deferred, Head, router } from '@inertia-solid/solid'
import { For } from 'solid-js'
import { PageHeader } from '~/components/page-header'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
import { Skeleton } from '~/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '~/components/ui/table'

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
      <PageHeader
        title="Books"
        description="The rows come from SQLite on the server. The stats are a deferred prop that arrives in a second request after the page renders."
      />
      <Card>
        <CardHeader>
          <CardTitle class="flex flex-wrap items-center gap-2">
            Library
            <Badge variant="outline">deferred stats</Badge>
          </CardTitle>
          <Deferred
            data="stats"
            fallback={
              <div id="stats-loading" aria-busy="true" class="py-0.5">
                <span class="sr-only">Loading stats…</span>
                <Skeleton class="h-4 w-44" />
              </div>
            }
          >
            <p id="stats" class="text-sm text-muted-foreground">
              {props.stats!.total} books, {props.stats!.earliest}–{props.stats!.latest}
            </p>
          </Deferred>
          <CardAction>
            <Button id="reload-books" type="button" variant="outline" size="sm" onClick={() => router.reload({ only: ['books'] })}>
              Reload books
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Author</TableHead>
                <TableHead class="text-right">Year</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody id="books">
              <For each={props.books} keyed={false}>
                {(book) => (
                  <TableRow>
                    <TableCell class="font-medium whitespace-normal">{book().title}</TableCell>
                    <TableCell class="text-muted-foreground whitespace-normal">{book().author}</TableCell>
                    <TableCell class="text-right tabular-nums">{book().year}</TableCell>
                  </TableRow>
                )}
              </For>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  )
}
