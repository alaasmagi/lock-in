import { describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { MOBILE_QUERY, useIsMobile } from './useIsMobile'

function fakeQuery(matches: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  const query = {
    matches,
    addEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) => listeners.delete(listener),
    fire: (next: boolean) => listeners.forEach((listener) => listener({ matches: next } as MediaQueryListEvent)),
    listeners,
  }
  window.matchMedia = vi.fn().mockReturnValue(query) as unknown as typeof window.matchMedia
  return query
}

describe('useIsMobile', () => {
  it('follows the below-1280 px media query', () => {
    const query = fakeQuery(true)
    const scope = effectScope()
    const isMobile = scope.run(() => useIsMobile())!

    expect(window.matchMedia).toHaveBeenCalledWith(MOBILE_QUERY)
    expect(isMobile.value).toBe(true)

    query.fire(false)
    expect(isMobile.value).toBe(false)

    scope.stop()
    expect(query.listeners.size).toBe(0)
  })
})
