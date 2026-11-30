import type { FormDataType, UseFormArguments, UseHttpSubmitOptions } from '@inertiajs/core'
import type { FormHelper, PrecognitiveArguments, Precognition } from './formHelper'
import { notImplemented } from './notImplemented'

/** A `useHttp` object: submits are plain requests that resolve to the response body, also kept as `response`. */
export interface UseHttp<TForm extends object, TResponse = unknown>
  extends FormHelper<TForm, UseHttpSubmitOptions<TResponse, TForm>, Promise<TResponse>> {
  readonly response: TResponse | null
  optimistic(callback: (current: TForm) => Partial<TForm>): this
  withAllErrors(): this
}

export default function useHttp<TForm extends FormDataType<TForm>, TResponse = unknown>(
  ...args: PrecognitiveArguments<TForm>
): UseHttp<TForm, TResponse> & Precognition<TForm>
export default function useHttp<TForm extends FormDataType<TForm>, TResponse = unknown>(
  ...args: UseFormArguments<TForm>
): UseHttp<TForm, TResponse>
export default function useHttp(): never {
  return notImplemented('useHttp')
}
