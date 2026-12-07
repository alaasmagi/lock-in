import { useEffect, useState } from 'react'

/** Date.now(), re-rendered every intervalMs (250 ms keeps the timer within the spec's 1 s). */
export function useNow(intervalMs = 250): number {
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])

  return now
}
