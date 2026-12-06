/** Server clock minus local clock, assuming the server read its time halfway through the round trip. */
export function computeClockOffset(serverTimeMs: number, sentAtMs: number, receivedAtMs: number): number {
  return serverTimeMs - (sentAtMs + receivedAtMs) / 2
}
