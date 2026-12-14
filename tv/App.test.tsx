import { act, render, screen } from '@testing-library/react-native'
import App from './App'
import { onSignedOut, restoreSession } from './src/auth/session'
import { useScreenAwake } from './src/hooks/useScreenAwake'

jest.mock('./src/auth/session', () => ({ onSignedOut: jest.fn(), restoreSession: jest.fn() }))
jest.mock('./src/hooks/useScreenAwake', () => ({ useScreenAwake: jest.fn() }))
jest.mock('./src/monitoring', () => ({ initMonitoring: jest.fn(), reportError: jest.fn() }))
// Stand-in screens; jest.mock factories may not use imports, so Text is required inside.
jest.mock('./src/screens/BoardScreen', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native')
  return { BoardScreen: () => <Text>board</Text> }
})
jest.mock('./src/screens/LinkScreen', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native')
  return { LinkScreen: ({ onLinked }: { onLinked: () => void }) => <Text onPress={onLinked}>link</Text> }
})

beforeEach(() => jest.clearAllMocks())

describe('App', () => {
  it('opens the board on a TV that was linked before', async () => {
    jest.mocked(restoreSession).mockResolvedValue(true)

    await render(<App />)

    expect(await screen.findByText('board')).toBeOnTheScreen()
  })

  it('shows the link screen on a new TV and the board once linked', async () => {
    jest.mocked(restoreSession).mockResolvedValue(false)
    await render(<App />)

    await act(async () => (await screen.findByText('link')).props.onPress())

    expect(screen.getByText('board')).toBeOnTheScreen()
  })

  it('goes back to the link screen when the TV is unlinked', async () => {
    jest.mocked(restoreSession).mockResolvedValue(true)
    await render(<App />)
    await screen.findByText('board')

    await act(() => jest.mocked(onSignedOut).mock.calls[0]![0]())

    expect(screen.getByText('link')).toBeOnTheScreen()
  })

  it('keeps the screen awake while the app is open', async () => {
    jest.mocked(restoreSession).mockResolvedValue(false)

    await render(<App />)

    expect(useScreenAwake).toHaveBeenCalled()
  })
})
