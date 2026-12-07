import { useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

/** True while the app is in the foreground; onResume runs each time it comes back from the background. */
export function useAppActive(onResume: () => void): boolean {
  // The state can be unknown right at launch; only a reported background counts as inactive.
  const [active, setActive] = useState(AppState.currentState !== 'background')
  const wasActive = useRef(active)
  const resume = useRef(onResume)
  resume.current = onResume

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      const nowActive = state === 'active'
      if (nowActive && !wasActive.current) resume.current()
      wasActive.current = nowActive
      setActive(nowActive)
    })
    return () => subscription.remove()
  }, [])

  return active
}
