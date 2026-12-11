import { ref, watch } from 'vue'

const STORAGE_KEY = 'lockin-play-here'

function initialPlayHere(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

const playHere = ref(initialPlayHere())

watch(playHere, (value) => {
  try {
    localStorage.setItem(STORAGE_KEY, String(value))
  } catch {
    // Storage unavailable: the choice still applies for this visit.
  }
})

/** Per device: whether this browser plays the music too, or only acts as a remote for the TV. */
export function usePlayHere() {
  return playHere
}
