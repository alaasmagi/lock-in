import { computed, onScopeDispose, ref } from 'vue'
import { useClockStore } from '../stores/clock'
import { useTimerStore } from '../stores/timer'
import { timerView, type TimerView } from '../utils/timerView'

const TICK_MS = 250

/** Live view of the timer, re-rendered every 250 ms from endsAt and the clock offset. It never changes the phase. */
export function useTimerView() {
  const timer = useTimerStore()
  const clock = useClockStore()
  const now = ref(clock.serverNow())
  const interval = setInterval(() => (now.value = clock.serverNow()), TICK_MS)
  onScopeDispose(() => clearInterval(interval))

  return computed<TimerView | null>(() => (timer.timer ? timerView(timer.timer, now.value) : null))
}
