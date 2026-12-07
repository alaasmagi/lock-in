/** The user code as the frame shows it: groups of character boxes split at the dash (WDJB-MJHT). */
export function codeGroups(userCode: string): string[][] {
  return userCode.split('-').map((group) => [...group])
}

/** Time left as m:ss, e.g. 9:41. */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`
}

/** Null before the first code arrives: the frame has no text for that moment. */
export function linkStatus(expiresAtMs: number | null, nowMs: number, unreachable: boolean): string | null {
  if (unreachable) return "Can't reach the sign-in server · retrying"
  if (expiresAtMs === null) return null
  return `Waiting for confirmation · code expires in ${formatCountdown(expiresAtMs - nowMs)}`
}
