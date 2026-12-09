import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import PrivacyView from './PrivacyView.vue'

function setMobile(matches: boolean): void {
  window.matchMedia = vi.fn().mockReturnValue({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as unknown as typeof window.matchMedia
}

function mountView() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'board', component: { render: () => null } },
      { path: '/privacy', name: 'privacy', component: PrivacyView },
    ],
  })
  return mount(PrivacyView, { global: { plugins: [router] } })
}

function buttonTexts(wrapper: ReturnType<typeof mountView>): string[] {
  return wrapper.findAll('header button').map((button) => button.text())
}

describe('PrivacyView', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('shows Open board and Sign in on desktop when signed out', () => {
    setMobile(false)

    expect(buttonTexts(mountView())).toEqual(['Open board', 'Sign in'])
  })

  it('hides Sign in when signed in', () => {
    setMobile(false)
    useAuthStore().token = 'tok'

    expect(buttonTexts(mountView())).toEqual(['Open board'])
  })

  it('shows only Sign in in the mobile top bar', () => {
    setMobile(true)

    expect(buttonTexts(mountView())).toEqual(['Sign in'])
  })

  it('links every section from the desktop list', () => {
    setMobile(false)
    const wrapper = mountView()

    const targets = wrapper.findAll('nav a').map((link) => link.attributes('href'))
    const sections = wrapper.findAll('section').map((section) => `#${section.attributes('id')}`)

    expect(targets).toEqual(sections)
    expect(targets).toHaveLength(9)
  })

  it('opens the mobile On this page box and closes it when a link is picked', async () => {
    setMobile(true)
    const wrapper = mountView()
    const toggle = wrapper.find('nav button')

    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('#privacy-toc-list').exists()).toBe(false)

    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')

    await wrapper.find('#privacy-toc-list a').trigger('click')
    expect(wrapper.find('#privacy-toc-list').exists()).toBe(false)
  })
})
