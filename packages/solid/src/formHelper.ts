import type {
  FormComponentMethods,
  FormComponentState,
  FormDataKeys,
  FormDataValues,
  Method,
  UrlMethodPair,
  UseFormTransformCallback,
  UseFormWithPrecognitionArguments,
} from '@inertiajs/core'
import type { NamedInputEvent, PrecognitionPath, ValidationConfig } from 'laravel-precognition'

/** Arguments that make `useForm` / `useHttp` precognitive from the start: an endpoint, then the data. */
export type PrecognitiveArguments<TForm> = [...UseFormWithPrecognitionArguments, TForm | (() => TForm)]

export type SetDataByObject<TForm> = (data: Partial<TForm>) => void
export type SetDataByMethod<TForm> = (data: (previousData: TForm) => TForm) => void
export type SetDataByKeyValuePair<TForm> = <K extends FormDataKeys<TForm>>(
  key: K,
  value: FormDataValues<TForm, K>,
) => void
export type SetDataAction<TForm extends object> = SetDataByObject<TForm> &
  SetDataByMethod<TForm> &
  SetDataByKeyValuePair<TForm>

/**
 * What `useForm` and `useHttp` share. The object is reactive: state members are getters, read them as
 * `form.data.name` inside JSX, a memo or an effect compute, and never destructure the object.
 */
export interface FormState<TForm extends object>
  extends Readonly<Omit<FormComponentState<TForm>, 'validating'>>,
    Pick<FormComponentMethods<TForm>, 'reset' | 'clearErrors' | 'resetAndClearErrors' | 'setError'> {
  readonly data: TForm
  setData: SetDataAction<TForm>
  setDefaults: {
    (): void
    <K extends FormDataKeys<TForm>>(field: K, value: FormDataValues<TForm, K>): void
    (fields: Partial<TForm>): void
  }
  transform(callback: UseFormTransformCallback<TForm>): void
  dontRemember<K extends FormDataKeys<TForm>>(...fields: K[]): this
  withPrecognition(...endpoint: UseFormWithPrecognitionArguments): this & Precognition<TForm>
}

/** `TOptions` and `TResult` are what a submit takes and gives back. */
export interface FormHelper<TForm extends object, TOptions, TResult>
  extends FormState<TForm>,
    Pick<FormComponentMethods<TForm>, 'cancel'>,
    Record<Method, (url: string, options?: TOptions) => TResult> {
  submit(...args: [Method, string, TOptions?] | [UrlMethodPair, TOptions?] | [TOptions?]): TResult
}

type ValidatedPath<TForm> = FormDataKeys<TForm> | PrecognitionPath<TForm>
type ValidateOptions<TPath> = ValidationConfig & { only?: Iterable<TPath> | ArrayLike<TPath> }

/** The members a form gains once it validates through Precognition. */
export interface Precognition<TForm extends object>
  extends Readonly<Pick<FormComponentState<TForm>, 'validating'>>,
    Pick<FormComponentMethods<TForm>, 'valid' | 'invalid' | 'touched' | 'validator'> {
  validate<P extends ValidatedPath<TForm>>(
    target?: P | NamedInputEvent | ValidateOptions<P>,
    options?: ValidateOptions<P>,
  ): this
  touch<K extends FormDataKeys<TForm>>(target: K | K[] | NamedInputEvent, ...targets: K[]): this
  withAllErrors(): this
  setValidationTimeout(ms: number): this
  validateFiles(): this
  withoutFileValidation(): this
  setErrors(errors: FormComponentState<TForm>['errors']): this
  forgetError<K extends FormDataKeys<TForm> | NamedInputEvent>(target: K): this
}
