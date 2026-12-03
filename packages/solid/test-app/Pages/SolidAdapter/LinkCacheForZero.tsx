import { Link } from '@inertia-solid/solid'

export default () => (
  <div>
    <Link href="/solid-adapter/link-cache-for-zero?target=1" prefetch cacheFor={0}>
      Prefetch
    </Link>
  </div>
)
