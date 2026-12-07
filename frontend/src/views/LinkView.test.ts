import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import LinkView from './LinkView.vue'

async function mountAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'board', component: { render: () => null } },
      { path: '/link', name: 'link', component: LinkView },
    ],
  })
  await router.push(path)
  const wrapper = mount(LinkView, { global: { plugins: [router] } })
  return { wrapper, router }
}

describe('LinkView', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('prefills the code from the QR link and normalizes it', async () => {
    const { wrapper } = await mountAt('/link?code=wdjb-mjht')

    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('WDJB-MJHT')
  })

  it('sends the user to Keycloak device verification with the code', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    const { wrapper } = await mountAt('/link')

    await wrapper.find('input').setValue(' abcd-efgh ')
    await wrapper.find('form').trigger('submit')

    expect(assign).toHaveBeenCalledWith('https://auth.test.local/realms/lock-in/device?user_code=ABCD-EFGH')
  })

  it('keeps Link TV disabled until a code is entered', async () => {
    const { wrapper } = await mountAt('/link')

    expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeDefined()
  })

  it('Cancel returns to the board when there is no page to go back to', async () => {
    const { wrapper, router } = await mountAt('/link')

    await wrapper.findAll('button').at(-1)!.trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('board')
  })
})
