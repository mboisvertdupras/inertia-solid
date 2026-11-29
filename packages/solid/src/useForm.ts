import type { FormDataType, OptimisticCallback, UseFormArguments, UseFormSubmitOptions } from '@inertiajs/core'
import type { FormHelper, PrecognitiveArguments, Precognition } from './formHelper'
import { notImplemented } from './notImplemented'

/** A `useForm` object: submits are router visits. */
export interface InertiaFormProps<TForm extends object> extends FormHelper<TForm, UseFormSubmitOptions, void> {
  optimistic<TProps>(callback: OptimisticCallback<TProps>): this
}

export default function useForm<TForm extends FormDataType<TForm>>(
  ...args: PrecognitiveArguments<TForm>
): InertiaFormProps<TForm> & Precognition<TForm>
export default function useForm<TForm extends FormDataType<TForm>>(
  ...args: UseFormArguments<TForm>
): InertiaFormProps<TForm>
export default function useForm(): never {
  return notImplemented('useForm')
}
