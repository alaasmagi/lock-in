import { ApiError } from '../api/client'
import { reportError } from '../monitoring'
import { useToastsStore } from '../stores/toasts'

/** Runs a user command; a stale token already reloaded the state, any other failure is shown and reported. */
export function useCommand() {
  const toasts = useToastsStore()

  return async function run(command: () => Promise<void>): Promise<void> {
    try {
      await command()
    } catch (error) {
      if (error instanceof ApiError && (error.isConcurrencyConflict || error.status === 401)) return
      reportError(error)
      toasts.push({
        key: 'command-failed',
        tone: 'danger',
        title: 'Could not save the change',
        description: error instanceof ApiError ? error.message : 'Check the connection and try again.',
      })
    }
  }
}
