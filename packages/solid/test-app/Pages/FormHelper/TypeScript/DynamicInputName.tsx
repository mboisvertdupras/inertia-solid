// This component is used for checking the TypeScript implementation; there is no Playwright test depending on it.
import { useForm } from '@inertia-solid/solid'

interface ClientForm {
  name: string
  [key: string]: any // eslint-disable-line @typescript-eslint/no-explicit-any
}

export default function DynamicInputName() {
  const form = useForm<ClientForm>({
    name: '',
  })

  const handleChange = (e: Event & { currentTarget: HTMLInputElement }) => {
    const { name, value } = e.currentTarget
    form.setData(name, value)
  }

  return <input name="name" type="text" value={form.data.name} onInput={handleChange} />
}
