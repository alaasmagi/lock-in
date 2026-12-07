import { signOut, validToken } from '../auth/session'
import { config } from '../config'
import type { ProblemDetails } from './types'

export class ApiError extends Error {
  status: number
  title: string

  constructor(status: number, problem: ProblemDetails) {
    super(problem.detail ?? `Request failed (${status})`)
    this.status = status
    this.title = problem.title ?? 'REQUEST_FAILED'
  }

  /** Stale (412) or missing (428) If-Match: the state has already been reloaded. */
  get isConcurrencyConflict(): boolean {
    return this.status === 412 || this.status === 428
  }
}

export interface RequestOptions {
  body?: unknown
  ifMatch?: string | null
}

let concurrencyConflictHandler: (() => void) | null = null

export function onConcurrencyConflict(handler: () => void): void {
  concurrencyConflictHandler = handler
}

const signedOutError = () => new ApiError(401, { title: 'UNAUTHENTICATED', detail: 'The TV is not linked.' })

async function send(method: string, path: string, options: RequestOptions, token: string): Promise<Response> {
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  if (options.ifMatch) headers['If-Match'] = `"${options.ifMatch}"`

  return fetch(`${config.apiBaseUrl}${path}`, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })
}

/** Shared fetch wrapper for every backend call; bearer auth only. */
export async function apiRequest<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const token = await validToken()
  if (!token) throw signedOutError()

  let response = await send(method, path, options, token)
  if (response.status === 401) {
    // The token can be rejected before its local expiry (clock skew); one forced refresh, then the TV is unlinked.
    const fresh = await validToken(true)
    if (!fresh) throw signedOutError()
    response = await send(method, path, options, fresh)
    if (response.status === 401) await signOut()
  }

  if (response.ok) {
    return (response.status === 204 ? undefined : await response.json()) as T
  }

  const error = new ApiError(response.status, await readProblem(response))
  if (error.isConcurrencyConflict) concurrencyConflictHandler?.()
  throw error
}

async function readProblem(response: Response): Promise<ProblemDetails> {
  try {
    return (await response.json()) as ProblemDetails
  } catch {
    return {}
  }
}
