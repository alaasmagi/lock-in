import { ref } from 'vue'
import { defineStore } from 'pinia'
import { computeClockOffset } from '../utils/clock'

export const useClockStore = defineStore('clock', () => {
  const offsetMs = ref(0)
  // True once the hub's GetServerTime has been measured; the state response is only a fallback until then.
  const measured = ref(false)

  function measure(serverTimeMs: number, sentAtMs: number, receivedAtMs: number): void {
    offsetMs.value = computeClockOffset(serverTimeMs, sentAtMs, receivedAtMs)
    measured.value = true
  }

  function estimate(serverTimeMs: number, sentAtMs: number, receivedAtMs: number): void {
    if (!measured.value) offsetMs.value = computeClockOffset(serverTimeMs, sentAtMs, receivedAtMs)
  }

  function serverNow(): number {
    return Date.now() + offsetMs.value
  }

  return { offsetMs, measured, measure, estimate, serverNow }
})
