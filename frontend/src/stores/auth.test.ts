import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import * as keycloak from '../auth/keycloak'
import { useAuthStore } from './auth'

vi.mock('../auth/keycloak', () => ({
  initKeycloak: vi.fn(),
  getToken: vi.fn(),
  getClaims: vi.fn(),
  refreshToken: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
}))

describe('auth store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
    vi.mocked(keycloak.getClaims).mockReturnValue({ name: 'Ada Lovelace', email: 'ada@example.com' })
  })

  it('init mirrors the Keycloak session and the display claims', async () => {
    vi.mocked(keycloak.initKeycloak).mockResolvedValue(true)
    vi.mocked(keycloak.getToken).mockReturnValue('tok')
    const auth = useAuthStore()

    expect(await auth.init()).toBe(true)
    expect(auth.isAuthenticated).toBe(true)
    expect(auth.firstName).toBe('Ada')
    expect(auth.email).toBe('ada@example.com')
  })

  it('init without a session stays signed out', async () => {
    vi.mocked(keycloak.initKeycloak).mockResolvedValue(false)
    const auth = useAuthStore()

    expect(await auth.init()).toBe(false)
    expect(auth.isAuthenticated).toBe(false)
  })

  it('validToken returns the refreshed token and shares one refresh between callers', async () => {
    vi.mocked(keycloak.refreshToken).mockResolvedValue(true)
    vi.mocked(keycloak.getToken).mockReturnValue('fresh')
    const auth = useAuthStore()

    const [a, b] = await Promise.all([auth.validToken(), auth.validToken()])

    expect([a, b]).toEqual(['fresh', 'fresh'])
    expect(keycloak.refreshToken).toHaveBeenCalledTimes(1)
  })

  it('validToken clears the session when the refresh fails', async () => {
    vi.mocked(keycloak.refreshToken).mockResolvedValue(false)
    const auth = useAuthStore()
    auth.token = 'old'

    expect(await auth.validToken()).toBeNull()
    expect(auth.isAuthenticated).toBe(false)
  })

  it('logout clears the in-memory session and returns to the app root', () => {
    const auth = useAuthStore()
    auth.token = 'tok'

    auth.logout()

    expect(auth.token).toBeNull()
    expect(keycloak.logout).toHaveBeenCalledWith(`${window.location.origin}/`)
  })

  it('never writes tokens to web storage', async () => {
    vi.mocked(keycloak.initKeycloak).mockResolvedValue(true)
    vi.mocked(keycloak.getToken).mockReturnValue('tok')

    await useAuthStore().init()

    expect(localStorage.length).toBe(0)
    expect(sessionStorage.length).toBe(0)
  })
})
