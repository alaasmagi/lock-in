import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import * as keycloak from '../auth/keycloak'
import { ApiError, apiRequest, onConcurrencyConflict } from './client'

vi.mock('../auth/keycloak', () => ({
  initKeycloak: vi.fn(),
  getToken: vi.fn(),
  getClaims: vi.fn(() => ({ name: '', email: '' })),
  refreshToken: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
}))

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

describe('apiRequest', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(keycloak.refreshToken).mockResolvedValue(true)
    vi.mocked(keycloak.getToken).mockReturnValue('tok')
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('sends the bearer token to the API base URL without cookies', async () => {
    fetchMock.mockResolvedValue(json({ ok: true }))

    expect(await apiRequest('GET', '/api/v1/state')).toEqual({ ok: true })

    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe('https://api.test.local/api/v1/state')
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer tok')
    expect(init.credentials).toBe('omit')
  })

  it('sends the concurrency token quoted in If-Match and the body as JSON', async () => {
    fetchMock.mockResolvedValue(json({}))

    await apiRequest('PUT', '/api/v1/player/volume', { body: { volume: 40 }, ifMatch: 'abc' })

    const [, init] = fetchMock.mock.calls[0]!
    const headers = new Headers(init.headers)
    expect(headers.get('If-Match')).toBe('"abc"')
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(JSON.parse(init.body)).toEqual({ volume: 40 })
  })

  it('returns undefined for 204 No Content', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    expect(await apiRequest('DELETE', '/api/v1/todos/1', { ifMatch: 't' })).toBeUndefined()
  })

  it.each([412, 428])('on %i calls the conflict handler and throws a concurrency error', async (status) => {
    const handler = vi.fn()
    onConcurrencyConflict(handler)
    fetchMock.mockResolvedValue(json({ title: 'CONCURRENCY_CONFLICT', detail: 'Stale.' }, status))

    const error = await apiRequest('POST', '/api/v1/timer/start', { ifMatch: 'old' }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).isConcurrencyConflict).toBe(true)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('throws the problem details of other failures without reloading', async () => {
    const handler = vi.fn()
    onConcurrencyConflict(handler)
    fetchMock.mockResolvedValue(json({ title: 'TIMER_INVALID_TRANSITION', detail: 'Not running.' }, 422))

    const error = (await apiRequest('POST', '/api/v1/timer/pause').catch((e: unknown) => e)) as ApiError

    expect(error.status).toBe(422)
    expect(error.title).toBe('TIMER_INVALID_TRANSITION')
    expect(error.message).toBe('Not running.')
    expect(error.isConcurrencyConflict).toBe(false)
    expect(handler).not.toHaveBeenCalled()
  })

  it('sends the user to sign in when the session cannot be refreshed', async () => {
    vi.mocked(keycloak.refreshToken).mockResolvedValue(false)

    await expect(apiRequest('GET', '/api/v1/state')).rejects.toMatchObject({ status: 401 })

    expect(fetchMock).not.toHaveBeenCalled()
    expect(keycloak.login).toHaveBeenCalled()
  })

  it('sends the user to sign in when the API answers 401', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 401 }))

    await expect(apiRequest('GET', '/api/v1/state')).rejects.toMatchObject({ status: 401 })

    expect(keycloak.login).toHaveBeenCalled()
  })
})
