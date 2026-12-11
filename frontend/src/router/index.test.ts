import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { authGuard, routes } from './index'

vi.mock('../components/layout/AppShell.vue', () => ({ default: { template: '<router-view />' } }))
vi.mock('../views/BoardView.vue', () => ({ default: { template: '<p>board</p>' } }))
vi.mock('../views/SettingsView.vue', () => ({ default: { template: '<p>settings</p>' } }))
vi.mock('../views/SignInView.vue', () => ({ default: { template: '<p>sign in</p>' } }))
vi.mock('../views/LinkView.vue', () => ({ default: { template: '<p>link</p>' } }))
vi.mock('../views/PrivacyView.vue', () => ({ default: { template: '<p>privacy</p>' } }))
vi.mock('../views/LandingView.vue', () => ({ default: { template: '<p>landing</p>' } }))

function testRouter() {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.beforeEach(authGuard)
  return router
}

describe('router', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('sends signed-out users to sign in with the page they wanted', async () => {
    const router = testRouter()

    await router.push('/settings')

    expect(router.currentRoute.value.name).toBe('sign-in')
    expect(router.currentRoute.value.query.redirect).toBe('/settings')
  })

  it('shows signed-out users the landing page instead of the board', async () => {
    const router = testRouter()

    await router.push('/')

    expect(router.currentRoute.value.name).toBe('landing')
  })

  it('shows the landing page to signed-in users who open it', async () => {
    useAuthStore().token = 'tok'
    const router = testRouter()

    await router.push('/welcome')

    expect(router.currentRoute.value.name).toBe('landing')
  })

  it('lets signed-in users in and skips the sign-in page', async () => {
    useAuthStore().token = 'tok'
    const router = testRouter()

    await router.push('/settings')
    expect(router.currentRoute.value.name).toBe('settings')

    await router.push('/sign-in')
    expect(router.currentRoute.value.name).toBe('board')
  })

  it('keeps the TV code through sign-in so the QR link still works', async () => {
    const router = testRouter()

    await router.push('/link?code=WDJB-MJHT')

    expect(router.currentRoute.value.name).toBe('sign-in')
    expect(router.currentRoute.value.query.redirect).toBe('/link?code=WDJB-MJHT')
  })

  it('shows the privacy policy without signing in', async () => {
    const router = testRouter()

    await router.push('/privacy')

    expect(router.currentRoute.value.name).toBe('privacy')
  })

  it('sends unknown paths to the board', async () => {
    useAuthStore().token = 'tok'
    const router = testRouter()

    await router.push('/nope')

    expect(router.currentRoute.value.name).toBe('board')
  })
})
