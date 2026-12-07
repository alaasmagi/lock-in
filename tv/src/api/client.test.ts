import { signOut, validToken } from '../auth/session'
import { ApiError, apiRequest, onConcurrencyConflict } from './client'

jest.mock('../auth/session', () => ({ validToken: jest.fn(), signOut: jest.fn() }))

const validTokenMock = jest.mocked(validToken)
const fetchMock = jest.fn()
globalThis.fetch = fetchMock

const response = (status: number, body?: unknown) =>
  Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => (body === undefined ? Promise.reject(new SyntaxError('empty')) : Promise.resolve(body)),
  })

beforeEach(() => {
  jest.clearAllMocks()
  fetchMock.mockReset()
  validTokenMock.mockResolvedValue('tok')
})

describe('apiRequest', () => {
  it('sends the bearer token to the API base URL', async () => {
    fetchMock.mockReturnValue(response(200, { ok: true }))

    await expect(apiRequest('GET', '/api/v1/state')).resolves.toEqual({ ok: true })

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.test/api/v1/state')
    expect(init.headers).toEqual({ Authorization: 'Bearer tok' })
  })

  it('sends the concurrency token quoted in If-Match and the body as JSON', async () => {
    fetchMock.mockReturnValue(response(200, {}))

    await apiRequest('PUT', '/api/v1/player/volume', { body: { volume: 40 }, ifMatch: 'abc' })

    const [, init] = fetchMock.mock.calls[0]
    expect(init.headers).toEqual({ Authorization: 'Bearer tok', 'Content-Type': 'application/json', 'If-Match': '"abc"' })
    expect(JSON.parse(init.body)).toEqual({ volume: 40 })
  })

  it('returns undefined for 204 No Content', async () => {
    fetchMock.mockReturnValue(response(204))

    await expect(apiRequest('POST', '/api/v1/player/play', { ifMatch: 't' })).resolves.toBeUndefined()
  })

  it.each([412, 428])('on %i calls the conflict handler and throws a concurrency error', async (status) => {
    const handler = jest.fn()
    onConcurrencyConflict(handler)
    fetchMock.mockReturnValue(response(status, { title: 'CONCURRENCY_CONFLICT', detail: 'Stale.' }))

    const error = await apiRequest('POST', '/api/v1/timer/start', { ifMatch: 'old' }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).isConcurrencyConflict).toBe(true)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('throws the problem details of other failures without reloading', async () => {
    const handler = jest.fn()
    onConcurrencyConflict(handler)
    fetchMock.mockReturnValue(response(422, { title: 'TIMER_INVALID_TRANSITION', detail: 'Not running.' }))

    const error = (await apiRequest('POST', '/api/v1/timer/pause').catch((e: unknown) => e)) as ApiError

    expect(error.status).toBe(422)
    expect(error.title).toBe('TIMER_INVALID_TRANSITION')
    expect(error.message).toBe('Not running.')
    expect(handler).not.toHaveBeenCalled()
  })

  it('does not call the API when the TV is not linked', async () => {
    validTokenMock.mockResolvedValue(null)

    await expect(apiRequest('GET', '/api/v1/state')).rejects.toMatchObject({ status: 401 })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('retries once with a forced refresh after a 401', async () => {
    validTokenMock.mockResolvedValueOnce('old').mockResolvedValueOnce('new')
    fetchMock.mockReturnValueOnce(response(401)).mockReturnValueOnce(response(200, { ok: true }))

    await expect(apiRequest('GET', '/api/v1/state')).resolves.toEqual({ ok: true })

    expect(validTokenMock).toHaveBeenLastCalledWith(true)
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe('Bearer new')
    expect(signOut).not.toHaveBeenCalled()
  })

  it('unlinks the TV when the refreshed token is rejected too', async () => {
    fetchMock.mockReturnValue(response(401))

    await expect(apiRequest('GET', '/api/v1/state')).rejects.toMatchObject({ status: 401 })

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(signOut).toHaveBeenCalledTimes(1)
  })

  it('passes a network failure through without unlinking', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'))

    await expect(apiRequest('GET', '/api/v1/state')).rejects.toThrow('Network request failed')
    expect(signOut).not.toHaveBeenCalled()
  })
})
