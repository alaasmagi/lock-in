import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

async function freshTheme() {
  vi.resetModules()
  return (await import('./useTheme')).useTheme()
}

describe('useTheme', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia
  })

  it('starts from the saved theme and applies it to <html>', async () => {
    localStorage.setItem('ds-theme', 'dark')

    const theme = await freshTheme()

    expect(theme.value).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('falls back to the system preference', async () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia

    expect((await freshTheme()).value).toBe('dark')
  })

  it('a change is applied and remembered', async () => {
    const theme = await freshTheme()

    theme.value = 'dark'
    await nextTick()

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('ds-theme')).toBe('dark')
  })
})
