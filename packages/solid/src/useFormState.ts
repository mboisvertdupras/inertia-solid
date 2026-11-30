import {
  config,
  UseFormUtils,
  type ErrorValue,
  type FormDataErrors,
  type FormDataKeys,
  type Progress,
  type UrlMethodPair,
  type UseFormTransformCallback,
  type UseFormWithPrecognitionArguments,
} from '@inertiajs/core'
import { cloneDeep, isEqual } from 'es-toolkit'
import { get, has, set } from 'es-toolkit/compat'
import {
  createValidator,
  resolveName,
  toSimpleValidationErrors,
  type NamedInputEvent,
  type ValidationConfig,
  type Validator,
} from 'laravel-precognition'
import { createMemo, createSignal, createStore, deep, onCleanup, snapshot, type StoreSetter } from 'solid-js'
import type { FormState, Precognition } from './formHelper'
import { rememberEffect, restoreRemembered } from './useRemember'

export interface UseFormStateOptions<TForm extends object> {
  data: TForm | (() => TForm)
  /** Saves and restores the data and the errors in the history state under `${rememberKey}:data` and `:errors`. */
  rememberKey?: string | null
  precognitionEndpoint?: (() => UrlMethodPair) | null
}

/** What `useForm` and `useHttp` need besides the form object. In React these are refs and state setters. */
export interface FormStateInternals<TForm extends object> {
  form: FormState<TForm>
  /** The data including a `setData` made in the same tick. A store read lags its writes until the next flush. */
  latestData(): TForm
  commitDefaults(next: TForm): void
  /** The form's owner is still alive. A visit can finish after the component is gone. */
  isMounted(): boolean
  /** Runs the callback given to `transform`. */
  transformData(data: TForm): object
  precognitionEndpoint(): (() => UrlMethodPair) | null
  /** Whether validation errors keep every message per field (`withAllErrors()`, else `form.withAllErrors` config). */
  withAllErrors: { enabled(): boolean; enable(): void }
  /** `setDefaults` was called since the last submit, so a successful submit must not overwrite the defaults. */
  defaultsCalledInOnSuccess: boolean
  setProcessing(value: boolean): void
  setProgress(value: Progress | null): void
  markAsSuccessful(): void
  resetBeforeSubmit(): void
  finishProcessing(): void
  clearErrors(...fields: string[]): void
  setError(fieldOrFields: string | FormDataErrors<TForm>, value?: ErrorValue): void
}

/** `createStore` cannot prove `NoFn<T>` for a type parameter, so the generic store goes through one cast. */
const createFormStore = <T extends object>(initial: T) =>
  createStore(initial as unknown as Record<string, unknown>) as unknown as [T, StoreSetter<T>]

const restore = <T>(rememberKey: string | null | undefined, name: 'data' | 'errors'): T | undefined =>
  rememberKey ? restoreRemembered<T>(`${rememberKey}:${name}`) : undefined

export default function useFormState<TForm extends object>(options: UseFormStateOptions<TForm>): FormStateInternals<TForm> {
  const { data: dataOption, rememberKey } = options

  const isDataFunction = typeof dataOption === 'function'
  const resolveData = (): TForm => (isDataFunction ? (dataOption as () => TForm)() : dataOption)
  const initialData = cloneDeep(resolveData())

  // Plain closure variables, as React's refs. A component body runs once.
  let mounted = true
  let recentlySuccessfulTimeout: number | undefined
  let transformCallback: UseFormTransformCallback<TForm> = (data) => data
  let precognitionEndpoint = options.precognitionEndpoint ?? null
  let validator: Validator | null = null
  let withAllErrors: boolean | null = null
  const allErrorsEnabled = () => withAllErrors ?? config.get('form.withAllErrors')
  let excludeKeys: string[] = []

  const [data, setStoreData] = createFormStore(restore<TForm>(rememberKey, 'data') ?? initialData)
  const [errors, setStoreErrors] = createFormStore(
    restore<FormDataErrors<TForm>>(rememberKey, 'errors') ?? ({} as FormDataErrors<TForm>),
  )
  const [defaults, setStoreDefaults] = createFormStore(cloneDeep(initialData))
  const [processing, setProcessing] = createSignal(false)
  const [progress, setProgress] = createSignal<Progress | null>(null)
  const [wasSuccessful, setWasSuccessful] = createSignal(false)
  const [recentlySuccessful, setRecentlySuccessful] = createSignal(false)
  const [validating, setValidating] = createSignal(false)
  const [touchedFields, setTouchedFields] = createSignal<string[]>([])
  const [validFields, setValidFields] = createSignal<string[]>([])

  const isDirty = createMemo(() => !isEqual(deep(data), deep(defaults)))

  onCleanup(() => {
    mounted = false
    clearTimeout(recentlySuccessfulTimeout)
  })

  if (rememberKey) {
    rememberEffect(`${rememberKey}:data`, () => deep(data), () => excludeKeys)
    rememberEffect(`${rememberKey}:errors`, () => deep(errors))
  }

  // `snapshot` sees writes that are still pending, so a read after a write in the same tick is current.
  // It shares unchanged subtrees with the store, so the copy lets callers, `transform` included, change the result.
  const latestData = (): TForm => cloneDeep(snapshot(data))
  const latestDefaults = (): TForm => cloneDeep(snapshot(defaults))
  const latestErrors = (): FormDataErrors<TForm> => cloneDeep(snapshot(errors))

  const commitData = (next: TForm) => setStoreData(() => next)
  const commitDefaults = (next: TForm) => setStoreDefaults(() => next)

  const setData = (keyOrData: FormDataKeys<TForm> | ((previous: TForm) => TForm) | Partial<TForm>, value?: unknown) => {
    if (typeof keyOrData === 'string') {
      setStoreData((draft) => {
        set(draft, keyOrData, value)
      })
    } else if (typeof keyOrData === 'function') {
      commitData(keyOrData(latestData()))
    } else {
      commitData(keyOrData as TForm)
    }
  }

  const setDefaults = (fieldOrFields?: FormDataKeys<TForm> | Partial<TForm>, value?: unknown) => {
    if (isDataFunction) {
      throw new Error('You cannot call `defaults()` when using a function to define your form data.')
    }

    internals.defaultsCalledInOnSuccess = true

    let next: TForm

    if (typeof fieldOrFields === 'undefined') {
      next = latestData()
    } else if (typeof fieldOrFields === 'string') {
      next = set(latestDefaults(), fieldOrFields, value)
    } else {
      next = Object.assign(latestDefaults(), fieldOrFields)
    }

    validator?.defaults(cloneDeep(next) as Record<string, unknown>)
    commitDefaults(next)
  }

  const reset = (...fields: string[]) => {
    const resolved = isDataFunction ? cloneDeep(resolveData()) : latestDefaults()

    if (fields.length === 0) {
      if (isDataFunction) {
        commitDefaults(resolved)
      }

      commitData(cloneDeep(resolved))
    } else {
      const present = fields.filter((key) => has(resolved, key))

      if (isDataFunction) {
        setStoreDefaults((draft) => {
          present.forEach((key) => set(draft, key, cloneDeep(get(resolved, key))))
        })
      }

      setStoreData((draft) => {
        present.forEach((key) => set(draft, key, cloneDeep(get(resolved, key))))
      })
    }

    validator?.reset(...fields)
  }

  // Errors are written before the validator hears of the change, because the validator answers with its own
  // `errorsChanged`, whose errors win, as they do in React.
  const setError = (fieldOrFields: string | FormDataErrors<TForm>, value?: ErrorValue) => {
    const next = {
      ...latestErrors(),
      ...(typeof fieldOrFields === 'string' ? { [fieldOrFields]: value } : fieldOrFields),
    } as FormDataErrors<TForm>

    setStoreErrors(() => next)
    validator?.setErrors(next)
  }

  const clearErrors = (...fields: string[]) => {
    const current = latestErrors() as Record<string, unknown>
    const next = Object.fromEntries(
      Object.entries(current).filter(([field]) => fields.length > 0 && !fields.includes(field)),
    ) as FormDataErrors<TForm>

    setStoreErrors(() => next)

    if (validator) {
      if (fields.length === 0) {
        validator.setErrors({})
      } else {
        fields.forEach(validator.forgetError)
      }
    }
  }

  const resetAndClearErrors = (...fields: string[]) => {
    reset(...fields)
    clearErrors(...fields)
  }

  const markAsSuccessful = () => {
    clearErrors()
    setWasSuccessful(true)
    setRecentlySuccessful(true)

    recentlySuccessfulTimeout = window.setTimeout(() => {
      if (mounted) {
        setRecentlySuccessful(false)
      }
    }, config.get('form.recentlySuccessfulDuration'))
  }

  const resetBeforeSubmit = () => {
    setWasSuccessful(false)
    setRecentlySuccessful(false)
    clearTimeout(recentlySuccessfulTimeout)
  }

  const finishProcessing = () => {
    setProcessing(false)
    setProgress(null)
  }

  const dontRemember = (...fields: string[]) => {
    excludeKeys = fields

    return form
  }

  const validate = (field?: string | NamedInputEvent | ValidationConfig, validationConfig?: ValidationConfig) => {
    if (typeof field === 'object' && !('target' in field)) {
      validationConfig = field
      field = undefined
    }

    if (field === undefined) {
      validator!.validate(validationConfig)
    } else {
      const fieldName = resolveName(field)
      const transformed = transformCallback(latestData()) as Record<string, unknown>

      validator!.validate(fieldName, get(transformed, fieldName), validationConfig)
    }

    return form
  }

  const withPrecognition = (...args: UseFormWithPrecognitionArguments) => {
    precognitionEndpoint = UseFormUtils.createWayfinderCallback(...args)

    if (!validator) {
      const created = createValidator(
        (client) => {
          const { method, url } = precognitionEndpoint!()

          return client[method](url, transformCallback(latestData()) as Record<string, unknown>)
        },
        latestDefaults() as Record<string, unknown>,
      )

      validator = created

      created
        .on('validatingChanged', () => {
          setValidating(created.validating())
        })
        .on('validatedChanged', () => {
          setValidFields(created.valid())
        })
        .on('touchedChanged', () => {
          setTouchedFields(created.touched())
        })
        .on('errorsChanged', () => {
          const validationErrors = allErrorsEnabled()
            ? created.errors()
            : toSimpleValidationErrors(created.errors())

          setStoreErrors(() => validationErrors as FormDataErrors<TForm>)
          setValidFields(created.valid())
        })
    }

    const tap = (callback: () => void) => {
      callback()

      return form
    }

    Object.defineProperty(form, 'validating', { get: validating, enumerable: true, configurable: true })
    Object.assign(form, {
      validator: () => validator!,
      valid: (field: string) => validFields().includes(field),
      invalid: (field: string) => field in errors,
      touched: (field?: string) => (typeof field === 'string' ? touchedFields().includes(field) : touchedFields().length > 0),
      validate,
      touch: (field: string | NamedInputEvent | string[], ...fields: string[]) =>
        tap(() => {
          if (typeof field === 'string') {
            validator?.touch([field, ...fields])
          } else {
            validator?.touch(field)
          }
        }),
      withAllErrors: () =>
        tap(() => {
          withAllErrors = true
        }),
      withoutFileValidation: () => tap(() => validator?.withoutFileValidation()),
      setValidationTimeout: (duration: number) => tap(() => validator?.setTimeout(duration)),
      validateFiles: () => tap(() => validator?.validateFiles()),
      setErrors: (next: FormDataErrors<TForm>) => tap(() => setError(next)),
      forgetError: (field: string | NamedInputEvent) => tap(() => clearErrors(resolveName(field))),
    })

    return form as FormState<TForm> & Precognition<TForm>
  }

  // The one stable form object. State members are getters over the stores and signals, methods never change.
  const form = {
    get data() {
      return data
    },
    get isDirty() {
      return isDirty()
    },
    get errors() {
      return errors
    },
    get hasErrors() {
      return Object.keys(errors).length > 0
    },
    get processing() {
      return processing()
    },
    get progress() {
      return progress()
    },
    get wasSuccessful() {
      return wasSuccessful()
    },
    get recentlySuccessful() {
      return recentlySuccessful()
    },
    setData,
    transform: (callback: UseFormTransformCallback<TForm>) => {
      transformCallback = callback
    },
    setDefaults,
    reset,
    setError,
    clearErrors,
    resetAndClearErrors,
    dontRemember,
    withPrecognition,
  } as unknown as FormState<TForm>

  const internals: FormStateInternals<TForm> = {
    form,
    latestData,
    commitDefaults,
    isMounted: () => mounted,
    transformData: (current) => transformCallback(current),
    precognitionEndpoint: () => precognitionEndpoint,
    withAllErrors: {
      enabled: allErrorsEnabled,
      enable: () => {
        withAllErrors = true
      },
    },
    defaultsCalledInOnSuccess: false,
    setProcessing,
    setProgress,
    markAsSuccessful,
    resetBeforeSubmit,
    finishProcessing,
    clearErrors,
    setError,
  }

  if (precognitionEndpoint) {
    form.withPrecognition(precognitionEndpoint)
  }

  return internals
}
