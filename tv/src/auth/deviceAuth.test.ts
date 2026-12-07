import { linkDevice, requestDeviceCode, type DeviceCode } from './deviceAuth'

const fetchMock = jest.fn()
globalThis.fetch = fetchMock

const json = (status: number, body: unknown) =>
  Promise.resolve({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body) })

const deviceResponse = (code: string, interval?: number) =>
  json(200, {
    device_code: `device-${code}`,
    user_code: code,
    verification_uri: 'https://auth.test/realms/lock-in/device',
    verification_uri_complete: `https://auth.test/realms/lock-in/device?user_code=${code}`,
    expires_in: 600,
    interval,
  })

const tokenResponse = () => json(200, { access_token: 'access', refresh_token: 'refresh', expires_in: 300 })
const oauthError = (error: string) => json(400, { error })

function formOf(call: number): URLSearchParams {
  return new URLSearchParams(fetchMock.mock.calls[call][1].body as string)
}

beforeEach(() => {
  fetchMock.mockReset()
  jest.useFakeTimers()
})

afterEach(() => jest.useRealTimers())

describe('requestDeviceCode', () => {
  it('asks for an offline token for the TV client and reads the code', async () => {
    fetchMock.mockReturnValueOnce(deviceResponse('WDJB-MJHT', 10))

    await expect(requestDeviceCode()).resolves.toEqual({
      deviceCode: 'device-WDJB-MJHT',
      userCode: 'WDJB-MJHT',
      verificationUriComplete: 'https://auth.test/realms/lock-in/device?user_code=WDJB-MJHT',
      expiresInMs: 600_000,
      intervalMs: 10_000,
    })
    expect(fetchMock.mock.calls[0][0]).toBe('https://auth.test/realms/lock-in/protocol/openid-connect/auth/device')
    expect(Object.fromEntries(formOf(0))).toEqual({ client_id: 'lock-in-tv', scope: 'offline_access' })
  })

  it('polls every 5 s when Keycloak sends no interval', async () => {
    fetchMock.mockReturnValueOnce(deviceResponse('WDJB-MJHT'))

    expect((await requestDeviceCode()).intervalMs).toBe(5_000)
  })
})

describe('linkDevice', () => {
  const codes: DeviceCode[] = []
  const onCode = (code: DeviceCode) => codes.push(code)

  beforeEach(() => (codes.length = 0))

  it('polls at the interval until the user approves and returns the tokens', async () => {
    fetchMock
      .mockReturnValueOnce(deviceResponse('AAAA-AAAA'))
      .mockReturnValueOnce(oauthError('authorization_pending'))
      .mockReturnValueOnce(tokenResponse())
    const result = linkDevice(onCode, new AbortController().signal)

    await jest.advanceTimersByTimeAsync(4_999)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    await jest.advanceTimersByTimeAsync(5_001)

    await expect(result).resolves.toEqual({ accessToken: 'access', refreshToken: 'refresh', expiresInMs: 300_000 })
    expect(codes.map((c) => c.userCode)).toEqual(['AAAA-AAAA'])
    expect(Object.fromEntries(formOf(1))).toEqual({
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
      device_code: 'device-AAAA-AAAA',
      client_id: 'lock-in-tv',
    })
  })

  it('adds 5 s to the interval on slow_down', async () => {
    fetchMock
      .mockReturnValueOnce(deviceResponse('AAAA-AAAA'))
      .mockReturnValueOnce(oauthError('slow_down'))
      .mockReturnValueOnce(tokenResponse())
    const result = linkDevice(onCode, new AbortController().signal)

    await jest.advanceTimersByTimeAsync(5_000)
    await jest.advanceTimersByTimeAsync(9_999)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    await jest.advanceTimersByTimeAsync(1)

    await expect(result).resolves.toMatchObject({ accessToken: 'access' })
  })

  it.each(['expired_token', 'access_denied'])('shows a new code after %s', async (error) => {
    fetchMock
      .mockReturnValueOnce(deviceResponse('AAAA-AAAA'))
      .mockReturnValueOnce(oauthError(error))
      .mockReturnValueOnce(deviceResponse('BBBB-BBBB'))
      .mockReturnValueOnce(tokenResponse())
    const result = linkDevice(onCode, new AbortController().signal)

    await jest.advanceTimersByTimeAsync(10_000)

    await expect(result).resolves.toMatchObject({ accessToken: 'access' })
    expect(codes.map((c) => c.userCode)).toEqual(['AAAA-AAAA', 'BBBB-BBBB'])
    expect(formOf(3).get('device_code')).toBe('device-BBBB-BBBB')
  })

  it('keeps polling the same code when the network fails', async () => {
    fetchMock
      .mockReturnValueOnce(deviceResponse('AAAA-AAAA'))
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockReturnValueOnce(tokenResponse())
    const result = linkDevice(onCode, new AbortController().signal)

    await jest.advanceTimersByTimeAsync(10_000)

    await expect(result).resolves.toMatchObject({ accessToken: 'access' })
    expect(codes).toHaveLength(1)
  })

  it('throws on any other Keycloak error', async () => {
    fetchMock.mockReturnValueOnce(deviceResponse('AAAA-AAAA')).mockReturnValueOnce(oauthError('invalid_client'))
    const result = linkDevice(onCode, new AbortController().signal)
    const assertion = expect(result).rejects.toMatchObject({ code: 'invalid_client' })

    await jest.advanceTimersByTimeAsync(5_000)

    await assertion
  })

  it('stops polling when aborted', async () => {
    fetchMock.mockReturnValueOnce(deviceResponse('AAAA-AAAA'))
    const controller = new AbortController()
    const result = linkDevice(onCode, controller.signal)
    const assertion = expect(result).rejects.toBeDefined()

    await jest.advanceTimersByTimeAsync(1_000)
    controller.abort()

    await assertion
    await jest.advanceTimersByTimeAsync(10_000)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
