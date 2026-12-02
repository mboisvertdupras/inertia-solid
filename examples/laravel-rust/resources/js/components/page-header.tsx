import { Show } from 'solid-js'

type PageHeaderProps = { title: string; description?: string }

export const PageHeader = (props: PageHeaderProps) => (
  <header class="space-y-2">
    <h1 class="text-3xl font-semibold tracking-tight text-balance">{props.title}</h1>
    <Show when={props.description}>
      <p class="max-w-2xl text-muted-foreground text-pretty">{props.description}</p>
    </Show>
  </header>
)
