import type {
  FormComponentProps,
  FormComponentRef,
  FormComponentSlotProps,
  FormDataConvertible,
} from '@inertiajs/core'
import type { JSX } from '@solidjs/web'
import { notImplemented } from './notImplemented'

export type FormProps<TForm extends object = Record<string, FormDataConvertible>> = FormComponentProps<TForm> &
  Omit<JSX.FormHTMLAttributes<HTMLFormElement>, keyof FormComponentProps | 'children' | 'ref'> & {
    /** Plain children, or a render function receiving the reactive slot props (members are getters and methods). */
    children?: JSX.Element | ((slot: FormComponentSlotProps<TForm>) => JSX.Element)
    /** Receives the same object as the slot props once the form is created. */
    ref?: (form: FormComponentRef<TForm>) => void
  }

export default function Form<TForm extends object = Record<string, FormDataConvertible>>(
  _props: FormProps<TForm>,
): JSX.Element {
  return notImplemented('Form')
}

/** The nearest `<Form>`'s ref object, or `undefined` outside a form. */
export function useFormContext<TForm extends object = Record<string, FormDataConvertible>>():
  | FormComponentRef<TForm>
  | undefined {
  return notImplemented('useFormContext')
}
