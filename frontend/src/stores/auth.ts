import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  getClaims,
  getToken,
  initKeycloak,
  login as kcLogin,
  logout as kcLogout,
  refreshToken,
} from '../auth/keycloak'

export const useAuthStore = defineStore('auth', () => {
  // In-memory only by design, never web storage; startup silent SSO re-establishes it after a reload.
  const token = ref<string | null>(null)
  const name = ref('')
  const email = ref('')

  // Collapses concurrent refreshes (API calls + hub reconnects) into one call.
  let pending: Promise<string | null> | null = null

  const isAuthenticated = computed(() => token.value !== null)
  const firstName = computed(() => name.value.trim().split(/\s+/)[0] ?? '')

  function sync(): boolean {
    token.value = getToken()
    const claims = token.value ? getClaims() : { name: '', email: '' }
    name.value = claims.name
    email.value = claims.email
    return token.value !== null
  }

  async function init(): Promise<boolean> {
    return (await initKeycloak()) && sync()
  }

  /** The current access token, refreshed first when it expires within 30 s; null when the session is gone. */
  function validToken(): Promise<string | null> {
    if (pending) return pending
    pending = (async () => {
      try {
        if ((await refreshToken()) && sync()) return token.value
        clear()
        return null
      } finally {
        pending = null
      }
    })()
    return pending
  }

  function login(returnTo = window.location.href): void {
    void kcLogin(new URL(returnTo, window.location.origin).toString())
  }

  function clear(): void {
    token.value = null
    name.value = ''
    email.value = ''
  }

  function logout(): void {
    clear()
    void kcLogout(new URL('/', window.location.origin).toString())
  }

  return { token, name, email, isAuthenticated, firstName, init, validToken, login, logout }
})
