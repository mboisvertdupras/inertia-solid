import {
  config,
  hasFiles,
  http,
  HttpCancelledError,
  HttpResponseError,
  mergeDataIntoQueryString,
  objectToFormData,
  UseFormUtils,
  type Errors,
  type FormDataConvertible,
  type FormDataErrors,
  type FormDataType,
  type Method,
  type UseFormArguments,
  type UseFormSubmitArguments,
  type UseHttpSubmitArguments,
  type UseHttpSubmitOptions,
} from '@inertiajs/core'
import { cloneDeep } from 'es-toolkit'
import { toSimpleValidationErrors } from 'laravel-precognition'
import { createSignal } from 'solid-js'
import type { FormHelper, PrecognitiveArguments, Precognition } from './formHelper'
import useFormState from './useFormState'

/** A `useHttp` object: submits are plain requests that resolve to the response body, also kept as `response`. */
export interface UseHttp<TForm extends object, TResponse = unknown>
  extends FormHelper<TForm, UseHttpSubmitOptions<TResponse, TForm>, Promise<TResponse>> {
  readonly response: TResponse | null
  optimistic(callback: (current: TForm) => Partial<TForm>): this
  withAllErrors(): this
}

/** The request being made. A newer submit replaces it, and `rollback` is the data before an optimistic update. */
interface InFlight<TForm> {
  controller: AbortController
  rollback?: TForm
}

/** Every verb is `submit(verb, url, options)`. */
const verbs = ['get', 'post', 'put', 'patch', 'delete', 'query'] as const satisfies readonly Method[]

export default function useHttp<TForm extends FormDataType<TForm>, TResponse = unknown>(
  ...args: PrecognitiveArguments<TForm>
): UseHttp<TForm, TResponse> & Precognition<TForm>
export default function useHttp<TForm extends FormDataType<TForm>, TResponse = unknown>(
  ...args: UseFormArguments<TForm>
): UseHttp<TForm, TResponse>
export default function useHttp<TForm extends FormDataType<TForm>, TResponse = unknown>(
  ...args: UseFormArguments<TForm>
): UseHttp<TForm, TResponse> {
  const { rememberKey, data, precognitionEndpoint } = UseFormUtils.parseUseFormArguments<TForm>(...args)
  const state = useFormState<TForm>({ data, rememberKey, precognitionEndpoint })
  const [response, setResponse] = createSignal<TResponse | null>(null)

  let inFlight: InFlight<TForm> | null = null
  let pendingOptimistic: ((current: TForm) => Partial<TForm>) | null = null

  const form = state.form as unknown as UseHttp<TForm, TResponse>

  const submit = async (method: Method, url: string, options: UseHttpSubmitOptions<TResponse, TForm>): Promise<TResponse> => {
    if (options.onBefore?.() === false) {
      throw new Error('Request cancelled by onBefore')
    }

    state.defaultsCalledInOnSuccess = false

    if (state.isMounted()) {
      state.resetBeforeSubmit()
    }

    const flight: InFlight<TForm> = { controller: new AbortController() }

    inFlight = flight
    options.onCancelToken?.({ cancel: () => flight.controller.abort() })

    const optimistic = options.optimistic ?? pendingOptimistic

    pendingOptimistic = null

    if (optimistic) {
      flight.rollback = state.latestData()

      const patch = optimistic(cloneDeep(flight.rollback))

      form.setData((current) => Object.assign(current, patch))
    }

    if (state.isMounted()) {
      state.setProcessing(true)
    }

    options.onStart?.()

    const transformed = state.transformData(state.latestData()) as Record<string, FormDataConvertible>

    let requestUrl = url
    let body: FormData | string | undefined
    let contentType: string | undefined

    if (method === 'get') {
      requestUrl = mergeDataIntoQueryString(method, url, transformed)[0]
    } else if (hasFiles(transformed)) {
      body = objectToFormData(
        transformed,
        new FormData(),
        null,
        config.get('form.forceIndicesArrayFormatInFormData') ? 'indices' : 'brackets',
      )
    } else {
      body = JSON.stringify(transformed)
      contentType = 'application/json'
    }

    try {
      const httpResponse = await http.getClient().request({
        method,
        url: requestUrl,
        data: body,
        headers: {
          Accept: 'application/json',
          ...(contentType ? { 'Content-Type': contentType } : {}),
          ...options.headers,
        },
        signal: flight.controller.signal,
        onUploadProgress: (event) => {
          if (state.isMounted()) {
            state.setProgress(event)
          }

          options.onProgress?.(event)
        },
      })

      const responseData = (httpResponse.data ? JSON.parse(httpResponse.data) : null) as TResponse

      if (httpResponse.status < 200 || httpResponse.status >= 300) {
        throw new HttpResponseError(`Request failed with status ${httpResponse.status}`, httpResponse)
      }

      if (state.isMounted()) {
        state.markAsSuccessful()
        setResponse(() => responseData)
      }

      options.onSuccess?.(responseData, httpResponse)

      if (state.isMounted() && !state.defaultsCalledInOnSuccess) {
        state.commitDefaults(state.latestData())
      }

      return responseData
    } catch (error) {
      if (flight.rollback && state.isMounted()) {
        form.setData(flight.rollback)
      }

      if (error instanceof HttpResponseError) {
        if (error.response.status === 422) {
          const validationErrors = JSON.parse(error.response.data).errors || {}
          const errors = (
            state.withAllErrors.enabled() ? validationErrors : toSimpleValidationErrors(validationErrors)
          ) as FormDataErrors<TForm>

          if (state.isMounted()) {
            state.clearErrors()
            state.setError(errors)
          }

          options.onError?.(errors as Errors)

          return undefined as TResponse
        }

        options.onHttpException?.(error.response)

        throw error
      }

      if (error instanceof HttpCancelledError || (error instanceof Error && error.name === 'AbortError')) {
        options.onCancel?.()

        throw new HttpCancelledError('Request was cancelled', url)
      }

      options.onNetworkError?.(error instanceof Error ? error : new Error('Unknown error'))

      throw error
    } finally {
      // A request that a newer submit replaced must not end the newer one's processing state.
      if (inFlight === flight) {
        inFlight = null

        if (state.isMounted()) {
          state.finishProcessing()
        }
      }

      options.onFinish?.()
    }
  }

  Object.defineProperty(form, 'response', { get: response, enumerable: true, configurable: true })
  Object.assign(
    form,
    Object.fromEntries(
      verbs.map((verb) => [
        verb,
        (url: string, options: UseHttpSubmitOptions<TResponse, TForm> = {}) => submit(verb, url, options),
      ]),
    ),
    {
      submit: (...submitArgs: UseHttpSubmitArguments<TResponse, TForm>) => {
        // Only the callbacks differ from a form submit, and `parseSubmitArguments` just passes them on.
        const parsed = UseFormUtils.parseSubmitArguments(
          submitArgs as unknown as UseFormSubmitArguments,
          state.precognitionEndpoint(),
        )

        return submit(parsed.method, parsed.url, parsed.options as unknown as UseHttpSubmitOptions<TResponse, TForm>)
      },
      cancel: () => inFlight?.controller.abort(),
      optimistic: (callback: (current: TForm) => Partial<TForm>) => {
        pendingOptimistic = callback

        return form
      },
      withAllErrors: () => {
        state.withAllErrors.enable()

        return form
      },
    },
  )

  return form
}
