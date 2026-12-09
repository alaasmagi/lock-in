import { act, render, screen } from '@testing-library/react-native'
import { linkDevice, OAuthError, type DeviceCode, type TokenSet } from '../auth/deviceAuth'
import { saveTokens } from '../auth/session'
import { reportError } from '../monitoring'
import { LinkScreen } from './LinkScreen'

jest.mock('../auth/deviceAuth', () => ({
  ...jest.requireActual<typeof import('../auth/deviceAuth')>('../auth/deviceAuth'),
  linkDevice: jest.fn(),
}))
jest.mock('../auth/session', () => ({ saveTokens: jest.fn(() => Promise.resolve()) }))
jest.mock('../monitoring', () => ({ reportError: jest.fn() }))

const code = (userCode: string): DeviceCode => ({
  deviceCode: `device-${userCode}`,
  userCode,
  verificationUriComplete: `https://auth.test/realms/lock-in/device?user_code=${userCode}`,
  expiresInMs: 600_000,
  intervalMs: 5_000,
})

const tokens: TokenSet = { accessToken: 'a', refreshToken: 'r', expiresInMs: 300_000 }

/** Lets the test show codes and finish or fail the link like Keycloak would. */
function controlLink() {
  const control = {} as { showCode: (c: DeviceCode) => void; approve: () => void; fail: (e: unknown) => void }
  jest.mocked(linkDevice).mockImplementation(
    (onCode) =>
      new Promise((resolve, reject) => {
        control.showCode = onCode
        control.approve = () => resolve(tokens)
        control.fail = reject
      }),
  )
  return control
}

beforeEach(() => {
  jest.useFakeTimers({ now: Date.parse('2026-12-07T10:00:00Z') })
  jest.clearAllMocks()
})

afterEach(() => jest.useRealTimers())

describe('LinkScreen', () => {
  it('shows the steps with the web client link page', async () => {
    controlLink()
    await render(<LinkScreen onLinked={jest.fn()} />)

    expect(screen.getByText('Link this TV')).toBeOnTheScreen()
    expect(screen.getByText('or open lockin.test/link on any device')).toBeOnTheScreen()
    expect(screen.getByText('OR ENTER THIS CODE')).toBeOnTheScreen()
  })

  it('shows skeletons in the QR tile and code boxes until the first code arrives', async () => {
    const link = controlLink()
    await render(<LinkScreen onLinked={jest.fn()} />)

    // The QR tile and the eight code boxes.
    expect(screen.getAllByTestId('skeleton')).toHaveLength(9)

    await act(() => link.showCode(code('WDJB-MJHT')))
    expect(screen.queryByTestId('skeleton')).toBeNull()
  })

  it('shows the code in boxes with the time left, counting down', async () => {
    const link = controlLink()
    await render(<LinkScreen onLinked={jest.fn()} />)

    await act(() => link.showCode(code('WDJB-MJHT')))
    for (const char of ['W', 'D', 'B', 'M', 'H', 'T', '–']) expect(screen.getByText(char)).toBeOnTheScreen()
    expect(screen.getAllByText('J')).toHaveLength(2)
    expect(screen.getByText('Waiting for confirmation · code expires in 10:00')).toBeOnTheScreen()

    await act(() => jest.advanceTimersByTime(19_000))
    expect(screen.getByText('Waiting for confirmation · code expires in 9:41')).toBeOnTheScreen()
  })

  it('replaces the code when Keycloak sends a new one', async () => {
    const link = controlLink()
    await render(<LinkScreen onLinked={jest.fn()} />)

    await act(() => link.showCode(code('AAAA-AAAA')))
    await act(() => link.showCode(code('BBBB-BBBB')))

    expect(screen.queryByText('A')).toBeNull()
    expect(screen.getAllByText('B')).toHaveLength(8)
  })

  it('stores the tokens and opens the board once approved', async () => {
    const link = controlLink()
    const onLinked = jest.fn()
    await render(<LinkScreen onLinked={onLinked} />)

    await act(async () => link.approve())

    expect(saveTokens).toHaveBeenCalledWith(tokens)
    expect(onLinked).toHaveBeenCalledTimes(1)
  })

  it('retries every 10 s while Keycloak cannot be reached, without reporting it', async () => {
    const link = controlLink()
    await render(<LinkScreen onLinked={jest.fn()} />)

    await act(async () => link.fail(new TypeError('Network request failed')))
    expect(screen.getByText("Can't reach the sign-in server · retrying")).toBeOnTheScreen()
    expect(reportError).not.toHaveBeenCalled()

    await act(() => jest.advanceTimersByTime(10_000))
    expect(linkDevice).toHaveBeenCalledTimes(2)
    await act(() => link.showCode(code('CCCC-CCCC')))
    expect(screen.getByText('Waiting for confirmation · code expires in 10:00')).toBeOnTheScreen()
  })

  it('reports a Keycloak error, which means the client is misconfigured', async () => {
    const link = controlLink()
    await render(<LinkScreen onLinked={jest.fn()} />)
    const error = new OAuthError('invalid_client')

    await act(async () => link.fail(error))

    expect(reportError).toHaveBeenCalledWith(error)
  })

  it('stops polling when the screen closes', async () => {
    controlLink()
    const { unmount } = await render(<LinkScreen onLinked={jest.fn()} />)
    const signal = jest.mocked(linkDevice).mock.calls[0]![1]

    await act(() => unmount())

    expect(signal.aborted).toBe(true)
  })
})
