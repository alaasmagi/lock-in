import { useCallback, useEffect, useState } from 'react'
import { onSignedOut, restoreSession } from './src/auth/session'
import { Canvas } from './src/components/Canvas'
import { useScreenAwake } from './src/hooks/useScreenAwake'
import { initMonitoring, reportError } from './src/monitoring'
import { BoardScreen } from './src/screens/BoardScreen'
import { LinkScreen } from './src/screens/LinkScreen'

type Screen = 'starting' | 'link' | 'board'

initMonitoring()

export default function App() {
  const [screen, setScreen] = useState<Screen>('starting')
  const showBoard = useCallback(() => setScreen('board'), [])
  // Spec Section 7: the screen stays awake while the app is open.
  useScreenAwake()

  useEffect(() => {
    onSignedOut(() => setScreen('link'))
    restoreSession()
      .then((linked) => setScreen(linked ? 'board' : 'link'))
      .catch((error: unknown) => {
        reportError(error)
        setScreen('link')
      })
  }, [])

  if (screen === 'link') return <LinkScreen onLinked={showBoard} />
  if (screen === 'board') return <BoardScreen />
  return <Canvas>{null}</Canvas>
}
