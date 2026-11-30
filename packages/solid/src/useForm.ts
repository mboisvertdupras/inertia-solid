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
import { createRoot, runWithOwner } from 'solid-js'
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

let reservedFormKeys: Set<string> | null = null
let bootstrapping = false

/** Logs an error for data keys that name a form member, as the Vue and Svelte adapters do. */
function validateFormDataKeys<TForm extends object>(data: TForm): void {
  if (bootstrapping) {
    return
  }

  if (reservedFormKeys === null) {
    bootstrapping = true
    try {
      // A detached root takes no hydration id, so the one-off probe cannot shift the ids of the component that runs it
      reservedFormKeys = runWithOwner(null, () =>
        createRoot((dispose) => {
          const keys = new Set(Object.keys(useForm({})))
          dispose()

          return keys
        }),
      )
    } catch {
      // Solid dev can throw when the first useForm runs inside a computation; skip validation for this call and retry on the next
    } finally {
      bootstrapping = false
    }

    if (reservedFormKeys === null) {
      return
    }
  }

  const conflicts = Object.keys(data).filter((key) => reservedFormKeys!.has(key))

  if (conflicts.length > 0) {
    console.error(
      `[Inertia] useForm() data contains field(s) that conflict with form properties: ${conflicts.map((k) => `"${k}"`).join(', ')}. ` +
        `These fields will be overwritten by form methods/properties. Please rename these fields.`,
    )
  }
}

export default function useForm<TForm extends FormDataType<TForm>>(
  ...args: PrecognitiveArguments<TForm>
): InertiaPrecognitiveFormProps<TForm>
export default function useForm<TForm extends FormDataType<TForm>>(...args: UseFormArguments<TForm>): InertiaFormProps<TForm>
export default function useForm<TForm extends FormDataType<TForm>>(
  ...args: UseFormArguments<TForm>
): InertiaFormProps<TForm> | InertiaPrecognitiveFormProps<TForm> {
  const { rememberKey, data, precognitionEndpoint } = UseFormUtils.parseUseFormArguments<TForm>(...args)
  validateFormDataKeys(typeof data === 'function' ? data() : data)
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
          state.commitDefaults(state.latestData())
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
