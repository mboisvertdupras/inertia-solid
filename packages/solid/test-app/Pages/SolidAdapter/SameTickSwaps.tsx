import { router } from '@inertia-solid/solid'

let mounts = 0

export default (props: { step?: number }) => {
  const mount = ++mounts

  const swapTwice = () => {
    router.push({ props: (current) => ({ ...current, step: 1 }) })
    router.push({ props: (current) => ({ ...current, step: 2 }) })
  }

  return (
    <div>
      <span id="mount">{mount}</span>
      <span id="step">{props.step ?? 0}</span>
      <button onClick={swapTwice}>Swap twice</button>
    </div>
  )
}
