import { useForm } from '@inertia-solid/solid'

export default () => {
  const form = useForm({ progress: 0 })

  return (
    <div>
      <div id="form-created">Form created with progress value: {form.data.progress}</div>
    </div>
  )
}
