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
  type HttpRequestConfig,
  type HttpResponse,
  type Method,
  type UseFormArguments,
  type UseFormSubmitArguments,
  type UseHttpSubmitArguments,
  type UseHttpSubmitOptions,
} from '@inertiajs/core'
import { cloneDeep } from 'es-toolkit'
import { toSimpleValidationErrors, type ValidationErrors } from 'laravel-precognition'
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

/** How a request ended, whatever way the HTTP client reported it. */
type Outcome<TResponse> =
  | { kind: 'success'; data: TResponse; response: HttpResponse }
  | { kind: 'invalid'; errors: ValidationErrors }
  | { kind: 'http-error'; error: HttpResponseError }
  | { kind: 'cancelled' }
  | { kind: 'failed'; error: Error }

/** A submit that has started. The newest one owns `processing` and is the one `cancel()` aborts. */
interface Attempt {
  controller: AbortController
}

type Encoded = { url: string; body?: FormData | string; headers: Record<string, string> }

const isSuccessStatus = (status: number) => status >= 200 && status < 300

const parseJson = (text: string): { value: unknown } | null => {
  try {
    return { value: JSON.parse(text) }
  } catch {
    return null
  }
}

/** A response with a failing status: validation errors when it is a 422 with a JSON body, an HTTP error otherwise. */
function fromFailedResponse(response: HttpResponse, url: string, error?: HttpResponseError): Outcome<never> {
  const body = response.status === 422 ? parseJson(response.data) : null

  if (body) {
    return { kind: 'invalid', errors: (body.value as { errors?: ValidationErrors } | null)?.errors || {} }
  }

  return {
    kind: 'http-error',
    error: error ?? new HttpResponseError(`Request failed with status ${response.status}`, response, url),
  }
}

/** Sends a request and reports how it ended. It never throws. */
async function send<TResponse>(request: HttpRequestConfig): Promise<Outcome<TResponse>> {
  try {
    const response = await http.getClient().request(request)

    if (!isSuccessStatus(response.status)) {
      return fromFailedResponse(response, request.url)
    }

    // An empty body (204) is a success without data.
    const data = (response.data ? JSON.parse(response.data) : null) as TResponse

    return { kind: 'success', data, response }
  } catch (error) {
    if (error instanceof HttpResponseError) {
      return fromFailedResponse(error.response, request.url, error)
    }

    if (error instanceof HttpCancelledError || (error instanceof Error && error.name === 'AbortError')) {
      return { kind: 'cancelled' }
    }

    return { kind: 'failed', error: error instanceof Error ? error : new Error('The request failed.') }
  }
}

/** GET puts the data in the query string, files make a multipart body, anything else is JSON. */
function encodeRequest(method: Method, url: string, data: Record<string, FormDataConvertible>): Encoded {
  if (method === 'get') {
    return { url: mergeDataIntoQueryString(method, url, data)[0], headers: {} }
  }

  if (hasFiles(data)) {
    const indices = config.get('form.forceIndicesArrayFormatInFormData')

    return { url, body: objectToFormData(data, new FormData(), null, indices ? 'indices' : 'brackets'), headers: {} }
  }

  return { url, body: JSON.stringify(data), headers: { 'Content-Type': 'application/json' } }
}

export default function useHttp<TForm extends FormDataType<TForm>, TResponse = unknown>(
  ...args: PrecognitiveArguments<TForm>
): UseHttp<TForm, TResponse> & Precognition<TForm>
export default function useHttp<TForm extends FormDataType<TForm>, TResponse = unknown>(
  ...args: UseFormArguments<TForm>
): UseHttp<TForm, TResponse>
export default function useHttp<TForm extends FormDataType<TForm>, TResponse = unknown>(
  ...args: UseFormArguments<TForm>
): UseHttp<TForm, TResponse> {
  type SubmitOptions = UseHttpSubmitOptions<TResponse, TForm>

  const { rememberKey, data, precognitionEndpoint } = UseFormUtils.parseUseFormArguments<TForm>(...args)
  const state = useFormState<TForm>({ data, rememberKey, precognitionEndpoint })
  const [response, setResponse] = createSignal<TResponse | null>(null)
  const form = state.form as unknown as UseHttp<TForm, TResponse>

  let newest: Attempt | null = null
  let pendingOptimistic: ((current: TForm) => Partial<TForm>) | null = null

  /** Shows the optimistic data, and returns what to restore if the request does not succeed. */
  const showOptimistic = (options: SubmitOptions): TForm | undefined => {
    const optimistic = options.optimistic ?? pendingOptimistic

    pendingOptimistic = null

    if (!optimistic) {
      return undefined
    }

    const before = state.latestData()
    const patch = optimistic(cloneDeep(before))

    form.setData((current) => Object.assign(current, patch))

    return before
  }

  /** Applies an outcome to the form and the callbacks. It resolves with the data, or throws. */
  const settle = (
    outcome: Outcome<TResponse>,
    url: string,
    options: SubmitOptions,
    restore: TForm | undefined,
  ): TResponse => {
    if (outcome.kind !== 'success' && restore) {
      form.setData(restore)
    }

    switch (outcome.kind) {
      case 'success':
        state.markAsSuccessful()
        setResponse(() => outcome.data)
        options.onSuccess?.(outcome.data, outcome.response)

        if (!state.defaultsCalledInOnSuccess) {
          state.commitDefaults(state.latestData())
        }

        return outcome.data

      case 'invalid': {
        const errors = (
          state.withAllErrors.enabled() ? outcome.errors : toSimpleValidationErrors(outcome.errors)
        ) as FormDataErrors<TForm>

        state.clearErrors()
        state.setError(errors)
        options.onError?.(errors as Errors)

        return undefined as TResponse
      }

      case 'http-error':
        options.onHttpException?.(outcome.error.response)

        throw outcome.error

      case 'cancelled':
        options.onCancel?.()

        throw new HttpCancelledError(undefined, url)

      case 'failed':
        options.onNetworkError?.(outcome.error)

        throw outcome.error
    }
  }

  const submit = async (method: Method, url: string, options: SubmitOptions): Promise<TResponse> => {
    if (options.onBefore?.() === false) {
      throw new Error('The request was stopped because onBefore returned false.')
    }

    state.defaultsCalledInOnSuccess = false
    state.resetBeforeSubmit()

    const attempt: Attempt = { controller: new AbortController() }

    newest = attempt
    options.onCancelToken?.({ cancel: () => attempt.controller.abort() })

    const restore = showOptimistic(options)

    state.setProcessing(true)
    options.onStart?.()

    const payload = state.transformData(state.latestData()) as Record<string, FormDataConvertible>
    const encoded = encodeRequest(method, url, payload)
    const outcome = await send<TResponse>({
      method,
      url: encoded.url,
      data: encoded.body,
      headers: { Accept: 'application/json', ...encoded.headers, ...options.headers },
      signal: attempt.controller.signal,
      onUploadProgress: (event) => {
        if (newest === attempt) {
          state.setProgress(event)
        }

        options.onProgress?.(event)
      },
    })

    try {
      return settle(outcome, url, options, restore)
    } finally {
      // An older request that ends while a newer one is in flight leaves `processing` to the newer one.
      if (newest === attempt) {
        state.finishProcessing()
        newest = null
      }

      options.onFinish?.()
    }
  }

  Object.defineProperty(form, 'response', { get: response, enumerable: true, configurable: true })
  Object.assign(form, {
    get: (url: string, options: SubmitOptions = {}) => submit('get', url, options),
    post: (url: string, options: SubmitOptions = {}) => submit('post', url, options),
    put: (url: string, options: SubmitOptions = {}) => submit('put', url, options),
    patch: (url: string, options: SubmitOptions = {}) => submit('patch', url, options),
    delete: (url: string, options: SubmitOptions = {}) => submit('delete', url, options),
    query: (url: string, options: SubmitOptions = {}) => submit('query', url, options),
    submit: (...submitArgs: UseHttpSubmitArguments<TResponse, TForm>) => {
      // Only the callbacks differ from a form submit, and `parseSubmitArguments` just passes them on.
      const parsed = UseFormUtils.parseSubmitArguments(
        submitArgs as unknown as UseFormSubmitArguments,
        state.precognitionEndpoint(),
      )

      return submit(parsed.method, parsed.url, parsed.options as unknown as SubmitOptions)
    },
    cancel: () => newest?.controller.abort(),
    optimistic: (callback: (current: TForm) => Partial<TForm>) => {
      pendingOptimistic = callback

      return form
    },
    withAllErrors: () => {
      state.withAllErrors.enable()

      return form
    },
  })

  return form
}
