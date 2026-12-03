import {
  config,
  FormComponentResetSymbol,
  formDataToObject,
  isUrlMethodPair,
  mergeDataIntoQueryString,
  resetFormFields,
  resolveUrlMethodPairComponent,
  UseFormUtils,
  type FormComponentProps,
  type FormComponentRef,
  type FormComponentSlotProps,
  type FormDataConvertible,
  type Method,
  type VisitOptions,
} from '@inertiajs/core'
import type { JSX } from '@solidjs/web'
import { isEqual } from 'es-toolkit'
import type { NamedInputEvent, ValidationConfig } from 'laravel-precognition'
import { createContext, createEffect, createMemo, createSignal, omit, onSettled, useContext } from 'solid-js'
import { renderSlot } from './slot'
import useForm, { type InertiaPrecognitiveFormProps } from './useForm'

export type FormProps<TForm extends object = Record<string, FormDataConvertible>> = FormComponentProps<TForm> &
  Omit<JSX.FormHTMLAttributes<HTMLFormElement>, keyof FormComponentProps | 'children' | 'ref'> & {
    /** Plain children, or a render function receiving the reactive slot props (members are getters and methods). */
    children?: JSX.Element | ((slot: FormComponentSlotProps<TForm>) => JSX.Element)
    /** Receives the same object as the slot props once the form is created. */
    ref?: (form: FormComponentRef<TForm>) => void
  }

type FormSubmitOptions = Omit<VisitOptions, 'data' | 'onPrefetched' | 'onPrefetching'>
type FormSubmitter = HTMLElement | null
type FormValues = Record<string, FormDataConvertible>

/** A `null` default, because a context without one throws outside its provider. `useFormContext` maps it to `undefined`. */
const FormContext = createContext<FormComponentRef | null>(null)

/** Props of the form component that must not reach the `form` element. */
const formOnlyProps = new Set<PropertyKey>([
  'action', 'method', 'headers', 'queryStringArrayFormat', 'errorBag', 'showProgress', 'transform', 'optimistic',
  'options', 'onStart', 'onProgress', 'onFinish', 'onBefore', 'onCancel', 'onSuccess', 'onError', 'onHttpException',
  'onNetworkError', 'onFlash', 'onCancelToken', 'onSubmitComplete', 'disableWhileProcessing', 'cancelOnUnmount',
  'resetOnError', 'resetOnSuccess', 'setDefaultsOnSuccess', 'invalidateCacheTags', 'validateFiles',
  'validationTimeout', 'withAllErrors', 'component', 'instant', 'children', 'ref', 'onBeforeUpdate',
])

const fieldEvents = ['input', 'change', 'reset'] as const

/**
 * The fields a `resetOnSuccess` or `resetOnError` option resets: `[]` is every field, a list is those fields, and
 * `null` is none.
 */
function resetTargets(option: boolean | string[] | undefined): string[] | null {
  if (option === true) {
    return []
  }

  return Array.isArray(option) && option.length > 0 ? option : null
}

/**
 * A form that collects its fields from the DOM and submits them through the router. It sits on a `useForm({})`
 * made precognitive, which keeps the errors, processing state and validator. Props are read where they are used,
 * so a prop that changes after mount affects the next submit.
 */
function FormImpl(props: FormProps): JSX.Element {
  let formElement: HTMLFormElement | undefined
  // The baseline for DOM operations (`reset`). `defaultValues` is the same baseline as an object, for `isDirty`.
  let defaultFormData = new FormData()
  // The data of the submit being handed to `useForm`, which `transform` and the request prefer over the DOM.
  let submission: FormValues | null = null

  const [fields, setFields] = createSignal<FormValues>({})
  const [defaultValues, setDefaultValues] = createSignal<FormValues>({})
  const isDirty = createMemo(() => !isEqual(fields(), defaultValues()))

  const endpoint = createMemo(() => {
    const target = props.action

    return isUrlMethodPair(target)
      ? { method: target.method, action: target.url }
      : { method: (props.method ?? 'get').toLowerCase() as Method, action: target ?? '' }
  })
  const pageComponent = createMemo(() => {
    if (props.component) {
      return props.component
    }

    return props.instant && isUrlMethodPair(props.action) ? resolveUrlMethodPairComponent(props.action) : null
  })

  const domFormData = (submitter?: FormSubmitter) =>
    formElement ? new FormData(formElement, submitter) : new FormData()
  const domValues = (submitter?: FormSubmitter) => formDataToObject(domFormData(submitter))

  const request = (submitter?: FormSubmitter) => {
    const [url, data] = mergeDataIntoQueryString(
      endpoint().method,
      endpoint().action,
      domValues(submitter),
      props.queryStringArrayFormat ?? 'brackets',
    )

    return { url, data }
  }

  // `useForm({})` is typed with no field names. The form collects its fields from the DOM, so any name is valid.
  const form = useForm({}).withPrecognition(
    () => endpoint().method,
    () => request().url,
  ) as unknown as InertiaPrecognitiveFormProps<FormValues>

  form.transform(() => {
    const data = submission ?? request().data

    return props.transform?.(data) ?? data
  })

  const adoptDefaults = (formData: FormData) => {
    const values = formDataToObject(formData)

    defaultFormData = formData
    setDefaultValues(values)
    setFields(values)
  }

  const clearErrors = (...names: string[]) => {
    form.clearErrors(...names)

    return form
  }

  const reset = (...names: string[]) => {
    if (formElement) {
      resetFormFields(formElement, defaultFormData, names)
    }

    form.reset(...names)
  }

  const resetAndClearErrors = (...names: string[]) => {
    clearErrors(...names)
    reset(...names)
  }

  const resetBy = (option: boolean | string[] | undefined) => {
    const targets = resetTargets(option)

    if (targets) {
      reset(...targets)
    }
  }

  const defaults = () => adoptDefaults(domFormData())

  const visitOptions = (data: FormValues): FormSubmitOptions => ({
    headers: props.headers,
    queryStringArrayFormat: props.queryStringArrayFormat,
    errorBag: props.errorBag,
    showProgress: props.showProgress ?? true,
    invalidateCacheTags: props.invalidateCacheTags,
    component: pageComponent(),
    optimistic: props.optimistic ? (pageProps) => props.optimistic?.(pageProps, data) : undefined,
    onCancelToken: props.onCancelToken,
    onBefore: props.onBefore,
    onBeforeUpdate: props.onBeforeUpdate,
    onStart: props.onStart,
    onProgress: props.onProgress,
    onFinish: props.onFinish,
    onCancel: props.onCancel,
    onSuccess: async (...args) => {
      const result = await props.onSuccess?.(...args)

      props.onSubmitComplete?.({ reset, defaults })
      resetBy(props.resetOnSuccess)

      if (props.setDefaultsOnSuccess === true) {
        defaults()
      }

      return result
    },
    onError: (...args) => {
      props.onError?.(...args)
      resetBy(props.resetOnError)
    },
    onHttpException: props.onHttpException,
    onNetworkError: props.onNetworkError,
    onFlash: props.onFlash,
    ...props.options,
  })

  const submit = (submitter?: FormSubmitter) => {
    const { url, data } = request(submitter)
    const { method } = endpoint()

    if (method === 'get' && submitter?.getAttribute('formtarget') === '_blank') {
      window.open(url, '_blank')

      return
    }

    submission = data

    try {
      form.submit(method, url, visitOptions(data))
    } finally {
      submission = null
    }
  }

  const slot: FormComponentRef = {
    get errors() {
      return form.errors
    },
    get hasErrors() {
      return form.hasErrors
    },
    get processing() {
      return form.processing
    },
    get progress() {
      return form.progress
    },
    get wasSuccessful() {
      return form.wasSuccessful
    },
    get recentlySuccessful() {
      return form.recentlySuccessful
    },
    get isDirty() {
      return isDirty()
    },
    get validating() {
      return form.validating
    },
    clearErrors,
    resetAndClearErrors,
    setError: form.setError,
    reset,
    submit,
    cancel: form.cancel,
    defaults,
    getData: (submitter?: FormSubmitter) => domValues(submitter),
    getFormData: (submitter?: FormSubmitter) => domFormData(submitter),
    valid: form.valid,
    invalid: form.invalid,
    validate: (field?: string | NamedInputEvent | ValidationConfig, validationConfig?: ValidationConfig) =>
      form.validate(...UseFormUtils.mergeHeadersForValidation(field, validationConfig, props.headers ?? {})),
    touch: form.touch,
    touched: form.touched,
    validator: () => form.validator(),
  }

  props.ref?.(slot)

  const followFields = (event: Event) => {
    if (event.type !== 'reset') {
      setFields(domValues())

      return
    }

    if ((event as CustomEvent).detail?.[FormComponentResetSymbol]) {
      // A programmatic reset restores the fields itself, so the native reset must not run.
      event.preventDefault()
    }

    setFields(formDataToObject(defaultFormData))
  }

  onSettled(() => {
    const element = formElement

    adoptDefaults(domFormData())
    form.setDefaults(domValues())
    fieldEvents.forEach((type) => element?.addEventListener(type, followFields))

    return () => {
      fieldEvents.forEach((type) => element?.removeEventListener(type, followFields))

      if (props.cancelOnUnmount) {
        form.cancel()
      }
    }
  })

  createEffect(
    () => props.validationTimeout ?? 1500,
    (timeout) => {
      form.setValidationTimeout(timeout)
    },
  )
  createEffect(
    () => props.validateFiles ?? false,
    (validateFiles) => {
      if (validateFiles) {
        form.validateFiles()
      } else {
        form.withoutFileValidation()
      }
    },
  )
  createEffect(
    () => props.withAllErrors ?? config.get('form.withAllErrors'),
    (withAllErrors) => {
      if (withAllErrors) {
        form.withAllErrors()
      }
    },
  )

  // Called where the children are inserted, under the provider, so a child sees `useFormContext()`.
  const renderChildren = () => renderSlot(props.children, slot)

  return (
    <FormContext value={slot}>
      <form
        {...(omit(props, (key) => formOnlyProps.has(key)) as JSX.FormHTMLAttributes<HTMLFormElement>)}
        ref={(element) => {
          formElement = element
        }}
        action={endpoint().action}
        method={endpoint().method as 'get' | 'post'}
        inert={props.disableWhileProcessing && form.processing ? true : undefined}
        onSubmit={(event) => {
          event.preventDefault()
          submit(event.submitter)
        }}
      >
        {renderChildren()}
      </form>
    </FormContext>
  )
}

export default FormImpl as unknown as <TForm extends object = FormValues>(props: FormProps<TForm>) => JSX.Element

/** The nearest `<Form>`'s ref object, or `undefined` outside a form. */
export function useFormContext<TForm extends object = FormValues>(): FormComponentRef<TForm> | undefined {
  return (useContext(FormContext) ?? undefined) as FormComponentRef<TForm> | undefined
}
