import {
  router,
  UseFormUtils,
  type CancelToken,
  type FormDataErrors,
  type FormDataType,
  type Method,
  type OptimisticCallback,
  type RequestPayload,
  type UseFormArguments,
  type UseFormSubmitArguments,
  type UseFormSubmitOptions,
  type VisitOptions,
} from '@inertiajs/core'
import { cloneDeep } from 'es-toolkit'
import type { FormHelper, PrecognitiveArguments, Precognition } from './formHelper'
import useFormState from './useFormState'

export type {
  FormState,
  Precognition,
  SetDataAction,
  SetDataByKeyValuePair,
  SetDataByMethod,
  SetDataByObject,
} from './formHelper'

/** A `useForm` object: submits are router visits. */
export interface InertiaFormProps<TForm extends object> extends FormHelper<TForm, UseFormSubmitOptions, void> {
  optimistic<TProps>(callback: OptimisticCallback<TProps>): this
}

export type InertiaForm<TForm extends object> = InertiaFormProps<TForm>
export type InertiaPrecognitiveFormProps<TForm extends object> = InertiaFormProps<TForm> & Precognition<TForm>

/** Every verb is `submit(verb, url, options)`. */
const verbs = ['get', 'post', 'put', 'patch', 'delete', 'query'] as const satisfies readonly Method[]

export default function useForm<TForm extends FormDataType<TForm>>(
  ...args: PrecognitiveArguments<TForm>
): InertiaPrecognitiveFormProps<TForm>
export default function useForm<TForm extends FormDataType<TForm>>(...args: UseFormArguments<TForm>): InertiaFormProps<TForm>
export default function useForm<TForm extends FormDataType<TForm>>(
  ...args: UseFormArguments<TForm>
): InertiaFormProps<TForm> | InertiaPrecognitiveFormProps<TForm> {
  const { rememberKey, data, precognitionEndpoint } = UseFormUtils.parseUseFormArguments<TForm>(...args)
  const state = useFormState<TForm>({ data, rememberKey, precognitionEndpoint })

  let cancelToken: CancelToken | null = null
  let pendingOptimistic: OptimisticCallback | null = null

  const submit = (...submitArgs: UseFormSubmitArguments) => {
    const { method, url, options } = UseFormUtils.parseSubmitArguments(submitArgs, state.precognitionEndpoint())

    state.defaultsCalledInOnSuccess = false

    const visitOptions: VisitOptions = {
      ...options,
      onCancelToken: (token) => {
        cancelToken = token

        return options.onCancelToken?.(token)
      },
      onBefore: (visit) => {
        state.resetBeforeSubmit()

        return options.onBefore?.(visit)
      },
      onStart: (visit) => {
        state.setProcessing(true)

        return options.onStart?.(visit)
      },
      onProgress: (event) => {
        state.setProgress(event || null)

        return options.onProgress?.(event)
      },
      onSuccess: async (page) => {
        if (state.isMounted()) {
          state.markAsSuccessful()
        }

        const result = options.onSuccess ? await options.onSuccess(page) : null

        if (state.isMounted() && !state.defaultsCalledInOnSuccess) {
          state.commitDefaults(cloneDeep(state.latestData()))
        }

        return result
      },
      onError: (errors) => {
        if (state.isMounted()) {
          state.clearErrors()
          state.setError(errors as FormDataErrors<TForm>)
        }

        return options.onError?.(errors)
      },
      onCancel: () => options.onCancel?.(),
      onFinish: (visit) => {
        if (state.isMounted()) {
          state.finishProcessing()
        }

        cancelToken = null

        return options.onFinish?.(visit)
      },
    }

    visitOptions.optimistic = visitOptions.optimistic ?? pendingOptimistic ?? undefined
    pendingOptimistic = null

    const transformed = state.transformData(state.latestData()) as RequestPayload

    if (method === 'delete') {
      router.delete(url, { ...visitOptions, data: transformed })
    } else {
      router[method](url, transformed, visitOptions)
    }
  }

  const form = state.form as unknown as InertiaFormProps<TForm>

  Object.assign(
    form,
    Object.fromEntries(
      verbs.map((verb) => [verb, (url: string, options: UseFormSubmitOptions = {}) => submit(verb, url, options)]),
    ),
    {
      submit,
      cancel: () => cancelToken?.cancel(),
      optimistic: <TProps>(callback: OptimisticCallback<TProps>) => {
        pendingOptimistic = callback as OptimisticCallback

        return form
      },
    },
  )

  return form
}
