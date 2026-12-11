import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import LandingView from './LandingView.vue'

const empty = { render: () => null }

function mountView() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'board', component: empty },
      { path: '/welcome', name: 'landing', component: LandingView },
      { path: '/privacy', name: 'privacy', component: empty },
    ],
  })
  return { router, wrapper: mount(LandingView, { global: { plugins: [router] } }) }
}

function navButtons(wrapper: ReturnType<typeof mountView>['wrapper']): string[] {
  return wrapper.findAll('header button').map((button) => button.text())
}

describe('LandingView', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('signed out: Sign in and Open LockIn both start the Keycloak login back to the board', async () => {
    const login = vi.spyOn(useAuthStore(), 'login').mockImplementation(() => {})
    const { wrapper } = mountView()

    expect(navButtons(wrapper)).toEqual(['Sign in', 'Open LockIn'])
    for (const button of wrapper.findAll('header button')) await button.trigger('click')

    expect(login).toHaveBeenCalledTimes(2)
    expect(login).toHaveBeenCalledWith('/')
  })

  it('signed in: hides Sign in and Open LockIn goes to the board', async () => {
    useAuthStore().token = 'tok'
    const { router, wrapper } = mountView()

    expect(navButtons(wrapper)).toEqual(['Open LockIn'])
    await wrapper.find('header button').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('board')
  })

  it('opens the Google Play listing in a new tab', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const { wrapper } = mountView()

    await wrapper.findAll('button').find((button) => button.text() === 'Get it on Google Play')!.trigger('click')

    expect(open).toHaveBeenCalledWith('https://play.google.com/store/apps/details?id=dev.alaasmagi.lockin', '_blank', 'noopener')
  })
})
