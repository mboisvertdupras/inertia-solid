import type { InertiaAppSSRResponse, PageProps, SharedPageProps } from '@inertiajs/core'
import { notImplemented } from './notImplemented'
import type {
  InertiaAppOptionsAuto,
  InertiaAppOptionsForCSR,
  InertiaAppOptionsForSSR,
  RenderFunction,
} from './types'

export default async function createInertiaApp<SharedProps extends PageProps = PageProps & SharedPageProps>(
  options: InertiaAppOptionsForCSR<SharedProps>,
): Promise<void>
export default async function createInertiaApp<SharedProps extends PageProps = PageProps & SharedPageProps>(
  options: InertiaAppOptionsForSSR<SharedProps>,
): Promise<InertiaAppSSRResponse>
export default async function createInertiaApp<SharedProps extends PageProps = PageProps & SharedPageProps>(
  options?: InertiaAppOptionsAuto<SharedProps>,
): Promise<void | RenderFunction<SharedProps>>
export default async function createInertiaApp(): Promise<never> {
  return notImplemented('createInertiaApp')
}
