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
import { createContext, createEffect, createMemo, createSignal, omit, onSettled, untrack, useContext } from 'solid-js'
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
  'validationTimeout', 'withAllErrors', 'component', 'instant', 'children', 'ref',
])

const formEvents = ['input', 'change', 'reset'] as const

/**
 * A form that collects its fields from the DOM and submits them through the router. It is built on
 * `useForm({}).withPrecognition(...)`, as React's is. Every prop is read when it is used, so a prop that changes
 * after mount affects the next submit.
 */
function FormImpl(props: FormProps): JSX.Element {
  let formElement: HTMLFormElement | undefined
  let defaultData = new FormData()
  const [isDirty, setIsDirty] = createSignal(false)

  const resolvedMethod = createMemo(() =>
    isUrlMethodPair(props.action) ? props.action.method : ((props.method ?? 'get').toLowerCase() as Method),
  )
  const resolvedAction = createMemo(() => (isUrlMethodPair(props.action) ? props.action.url : (props.action ?? '')))
  const resolvedComponent = createMemo(() => {
    if (props.component) {
      return props.component
    }

    return props.instant && isUrlMethodPair(props.action) ? resolveUrlMethodPairComponent(props.action) : null
  })

  const getFormData = (submitter?: FormSubmitter): FormData =>
    formElement ? new FormData(formElement, submitter) : new FormData()

  // The FormData becomes an object because two FormData instances can't be compared (for `isDirty`),
  // `mergeDataIntoQueryString` takes an object, and a FormData with nested keys submits badly.
  const getData = (submitter?: FormSubmitter): FormValues => formDataToObject(getFormData(submitter))

  const getUrlAndData = (submitter?: FormSubmitter): [string, FormValues] =>
    mergeDataIntoQueryString(
      resolvedMethod(),
      resolvedAction(),
      getData(submitter),
      props.queryStringArrayFormat ?? 'brackets',
    )

  const transform = (data: FormValues): FormValues => props.transform?.(data) ?? data
  const getTransformedData = (): FormValues => transform(getUrlAndData()[1])

  // `useForm({})` is typed with no field names. The form collects its fields from the DOM, so any name is valid.
  const form = useForm({}).withPrecognition(
    () => resolvedMethod(),
    () => getUrlAndData()[0],
  ) as unknown as InertiaPrecognitiveFormProps<FormValues>

  form.transform(getTransformedData)

  const updateDirtyState = (event: Event) => {
    if (event.type === 'reset' && (event as CustomEvent).detail?.[FormComponentResetSymbol]) {
      // A programmatic reset must not run the native reset.
      event.preventDefault()
    }

    setIsDirty(event.type === 'reset' ? false : !isEqual(getData(), formDataToObject(defaultData)))
  }

  const clearErrors = (...names: string[]) => {
    form.clearErrors(...names)

    return form
  }

  const reset = (...fields: string[]) => {
    if (formElement) {
      resetFormFields(formElement, defaultData, fields)
    }

    form.reset(...fields)
  }

  const resetAndClearErrors = (...fields: string[]) => {
    clearErrors(...fields)
    reset(...fields)
  }

  const defaults = () => {
    defaultData = getFormData()
    setIsDirty(false)
  }

  const maybeReset = (resetOption: boolean | string[] | undefined) => {
    if (!resetOption) {
      return
    }

    if (resetOption === true) {
      reset()
    } else if (resetOption.length > 0) {
      reset(...resetOption)
    }
  }

  const submit = (submitter?: FormSubmitter) => {
    const [url, data] = getUrlAndData(submitter)
    const formTarget = (submitter as HTMLButtonElement | HTMLInputElement | null)?.getAttribute('formtarget')

    if (formTarget === '_blank' && resolvedMethod() === 'get') {
      window.open(url, '_blank')

      return
    }

    const submitOptions: FormSubmitOptions = {
      headers: props.headers,
      queryStringArrayFormat: props.queryStringArrayFormat,
      errorBag: props.errorBag,
      showProgress: props.showProgress ?? true,
      invalidateCacheTags: props.invalidateCacheTags,
      component: resolvedComponent(),
      optimistic: props.optimistic ? (pageProps) => props.optimistic?.(pageProps, data) : undefined,
      onCancelToken: props.onCancelToken,
      onBefore: props.onBefore,
      onStart: props.onStart,
      onProgress: props.onProgress,
      onFinish: props.onFinish,
      onCancel: props.onCancel,
      onHttpException: props.onHttpException,
      onNetworkError: props.onNetworkError,
      onFlash: props.onFlash,
      onSuccess: async (...args) => {
        const result = await props.onSuccess?.(...args)

        props.onSubmitComplete?.({ reset, defaults })
        maybeReset(props.resetOnSuccess)

        if (props.setDefaultsOnSuccess === true) {
          defaults()
        }

        return result
      },
      onError: (...args) => {
        props.onError?.(...args)
        maybeReset(props.resetOnError)
      },
      ...props.options,
    }

    // The submitter's data replaces the transform until this submit has been handed to the router.
    form.transform(() => transform(data))
    form.submit(resolvedMethod(), url, submitOptions)
    form.transform(getTransformedData)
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
    getData,
    getFormData,
    validator: () => form.validator(),
    valid: form.valid,
    invalid: form.invalid,
    validate: (field?: string | NamedInputEvent | ValidationConfig, validationConfig?: ValidationConfig) =>
      form.validate(...UseFormUtils.mergeHeadersForValidation(field, validationConfig, props.headers ?? {})),
    touch: form.touch,
    touched: form.touched,
  }

  props.ref?.(slot)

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

  onSettled(() => {
    defaultData = getFormData()
    form.setDefaults(getData())

    formEvents.forEach((event) => formElement?.addEventListener(event, updateDirtyState))

    return () => {
      formEvents.forEach((event) => formElement?.removeEventListener(event, updateDirtyState))

      if (props.cancelOnUnmount) {
        form.cancel()
      }
    }
  })

  // Called where the children are inserted, under the provider, so a child sees `useFormContext()`.
  const renderChildren = () => {
    const children = props.children

    return typeof children === 'function' ? untrack(() => children(slot)) : children
  }

  return (
    <FormContext value={slot}>
      <form
        {...(omit(props, (key) => formOnlyProps.has(key)) as JSX.FormHTMLAttributes<HTMLFormElement>)}
        ref={(element) => {
          formElement = element
        }}
        action={resolvedAction()}
        method={resolvedMethod() as 'get' | 'post'}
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
