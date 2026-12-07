import * as SecureStore from 'expo-secure-store'
import { onSignedOut, restoreSession, saveTokens, signOut, validToken } from './session'

// Outside the factory so the stored token survives jest.resetModules (a restarted app).
const mockStore = new Map<string, string>()

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn((key: string) => Promise.resolve(mockStore.get(key) ?? null)),
  setItemAsync: jest.fn((key: string, value: string) => Promise.resolve(void mockStore.set(key, value))),
  deleteItemAsync: jest.fn((key: string) => Promise.resolve(void mockStore.delete(key))),
}))

const fetchMock = jest.fn()
globalThis.fetch = fetchMock

const json = (status: number, body: unknown) =>
  Promise.resolve({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body) })

const tokens = (n: number) => ({ accessToken: `access-${n}`, refreshToken: `refresh-${n}`, expiresInMs: 300_000 })

const signedOut = jest.fn()
onSignedOut(signedOut)

beforeEach(async () => {
  await signOut()
  fetchMock.mockReset()
  signedOut.mockReset()
  jest.useFakeTimers({ now: Date.parse('2026-12-07T12:00:00Z') })
})

afterEach(() => jest.useRealTimers())

describe('session', () => {
  it('keeps only the refresh token in secure storage', async () => {
    await saveTokens(tokens(1))

    expect(SecureStore.setItemAsync).toHaveBeenLastCalledWith('lockin.refreshToken', 'refresh-1')
    await expect(restoreSession()).resolves.toBe(true)
  })

  it('is not linked when nothing is stored', async () => {
    await expect(restoreSession()).resolves.toBe(false)
    await expect(validToken()).resolves.toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('returns the access token while it is valid for more than 30 s', async () => {
    await saveTokens(tokens(1))
    jest.advanceTimersByTime(269_000)

    await expect(validToken()).resolves.toBe('access-1')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('refreshes once for concurrent callers shortly before expiry and stores the new refresh token', async () => {
    await saveTokens(tokens(1))
    jest.advanceTimersByTime(271_000)
    fetchMock.mockReturnValueOnce(json(200, { access_token: 'access-2', refresh_token: 'refresh-2', expires_in: 300 }))

    await expect(Promise.all([validToken(), validToken()])).resolves.toEqual(['access-2', 'access-2'])
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(Object.fromEntries(new URLSearchParams(fetchMock.mock.calls[0][1].body as string))).toEqual({
      grant_type: 'refresh_token',
      refresh_token: 'refresh-1',
      client_id: 'lock-in-tv',
    })
    expect(SecureStore.setItemAsync).toHaveBeenLastCalledWith('lockin.refreshToken', 'refresh-2')
  })

  it('refreshes a still valid token when forced', async () => {
    await saveTokens(tokens(1))
    fetchMock.mockReturnValueOnce(json(200, { access_token: 'access-2', refresh_token: 'refresh-2', expires_in: 300 }))

    await expect(validToken(true)).resolves.toBe('access-2')
  })

  it('restores a linked TV after a restart through a refresh', async () => {
    await saveTokens(tokens(1))
    jest.resetModules()
    const restarted = jest.requireActual<typeof import('./session')>('./session')
    fetchMock.mockReturnValueOnce(json(200, { access_token: 'access-2', refresh_token: 'refresh-2', expires_in: 300 }))

    await expect(restarted.restoreSession()).resolves.toBe(true)
    await expect(restarted.validToken()).resolves.toBe('access-2')
  })

  it('signs out when Keycloak rejects the refresh token', async () => {
    await saveTokens(tokens(1))
    fetchMock.mockReturnValueOnce(json(400, { error: 'invalid_grant' }))

    await expect(validToken(true)).resolves.toBeNull()
    expect(signedOut).toHaveBeenCalledTimes(1)
    await expect(restoreSession()).resolves.toBe(false)
  })

  it('stays linked when the refresh fails because the network is down', async () => {
    await saveTokens(tokens(1))
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'))

    await expect(validToken(true)).rejects.toThrow('Network request failed')
    expect(signedOut).not.toHaveBeenCalled()
    await expect(restoreSession()).resolves.toBe(true)
  })

  it('stays linked when Keycloak answers with another error', async () => {
    await saveTokens(tokens(1))
    fetchMock.mockReturnValueOnce(json(400, { error: 'invalid_client' }))

    await expect(validToken(true)).rejects.toMatchObject({ code: 'invalid_client' })
    expect(signedOut).not.toHaveBeenCalled()
  })
})
