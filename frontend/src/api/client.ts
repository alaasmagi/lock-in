import { config } from '../config'
import { useAuthStore } from '../stores/auth'
import type { ProblemDetails } from '../types/api'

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

/** Shared fetch wrapper for every backend call; bearer auth only, so no cookies are sent. */
export async function apiRequest<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const auth = useAuthStore()
  const token = await auth.validToken()
  if (!token) {
    auth.login()
    throw new ApiError(401, { title: 'UNAUTHENTICATED', detail: 'The session has expired.' })
  }

  const headers = new Headers({ Authorization: `Bearer ${token}` })
  if (options.body !== undefined) headers.set('Content-Type', 'application/json')
  if (options.ifMatch) headers.set('If-Match', `"${options.ifMatch}"`)

  const response = await fetch(`${config.apiBaseUrl}${path}`, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    credentials: 'omit',
  })

  if (response.ok) {
    return (response.status === 204 ? undefined : await response.json()) as T
  }

  const error = new ApiError(response.status, await readProblem(response))
  if (response.status === 401) auth.login()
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
