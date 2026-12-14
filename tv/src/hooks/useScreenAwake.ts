import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'
import { useEffect } from 'react'
import { reportError } from '../monitoring'
import { useAppActive } from './useAppActive'

const TAG = 'lock-in'

/**
 * Keeps the screen awake while the app is open (spec Section 7), also after Android gives the app a new activity.
 * expo-keep-awake sets the flag on the activity's window but remembers active tags itself: a new window starts
 * without the flag while a remembered tag makes activate skip it, so the tag is released and taken again.
 */
async function keepAwake(): Promise<void> {
  await deactivateKeepAwake(TAG)
  await activateKeepAwakeAsync(TAG)
}

/** No release on unmount: the flag ends with the window, and the activity may already be gone by then. */
export function useScreenAwake(): void {
  useAppActive(() => void keepAwake().catch(reportError))

  useEffect(() => {
    keepAwake().catch(reportError)
  }, [])
}
