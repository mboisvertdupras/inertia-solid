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

type Initial<T> = T | (() => T)

/** Arguments that make `useForm` / `useHttp` precognitive from the start: an endpoint, then the data. */
export type PrecognitiveArguments<TForm> = [...UseFormWithPrecognitionArguments, Initial<TForm>]

/**
 * State shared by `useForm` and `useHttp`. The object is reactive: state members are getters, read them
 * as `form.data.name` inside JSX, a memo or an effect compute, and never destructure the object.
 * `TOptions` and `TResult` are what a submit takes and gives back.
 */
export interface FormHelper<TForm extends object, TOptions, TResult>
  extends Readonly<Omit<FormComponentState<TForm>, 'validating'>>,
    Pick<FormComponentMethods<TForm>, 'reset' | 'clearErrors' | 'resetAndClearErrors' | 'setError' | 'cancel'>,
    Record<Method, (url: string, options?: TOptions) => TResult> {
  readonly data: TForm
  setData(next: Partial<TForm>): void
  setData(update: (current: TForm) => TForm): void
  setData<K extends FormDataKeys<TForm>>(path: K, value: FormDataValues<TForm, K>): void
  setDefaults(next?: Partial<TForm>): void
  setDefaults<K extends FormDataKeys<TForm>>(path: K, value: FormDataValues<TForm, K>): void
  transform(callback: UseFormTransformCallback<TForm>): void
  submit(...args: [Method, string, TOptions?] | [UrlMethodPair, TOptions?] | [TOptions?]): TResult
  dontRemember<K extends FormDataKeys<TForm>>(...paths: K[]): this
  withAllErrors(): this
  withPrecognition(...endpoint: UseFormWithPrecognitionArguments): this & Precognition<TForm>
}

type ValidatedPath<TForm> = FormDataKeys<TForm> | PrecognitionPath<TForm>
type ValidateOptions<TPath> = ValidationConfig & { only?: Iterable<TPath> }

/** The members a form gains once it validates through Precognition. */
export interface Precognition<TForm extends object>
  extends Readonly<Pick<FormComponentState<TForm>, 'validating'>>,
    Pick<FormComponentMethods<TForm>, 'valid' | 'invalid' | 'touched' | 'validator'> {
  validate<P extends ValidatedPath<TForm>>(
    target?: P | NamedInputEvent | ValidateOptions<P>,
    options?: ValidateOptions<P>,
  ): this
  touch<K extends FormDataKeys<TForm>>(...targets: (K | K[] | NamedInputEvent)[]): this
  setValidationTimeout(ms: number): this
  validateFiles(): this
  withoutFileValidation(): this
  setErrors(errors: FormComponentState<TForm>['errors']): this
  forgetError<K extends FormDataKeys<TForm>>(target: K | NamedInputEvent): this
}
