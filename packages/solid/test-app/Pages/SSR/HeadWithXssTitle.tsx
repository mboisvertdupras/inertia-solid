import { Head } from '@inertia-solid/solid'

export default (props: { title: string }) => {
  return (
    <>
      <Head title={props.title} />
      <div>
        <p>Head title escaping test</p>
      </div>
    </>
  )
}
