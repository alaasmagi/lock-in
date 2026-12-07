import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount, type VueWrapper } from '@vue/test-utils'
import { useSpaceKey } from './useSpaceKey'

function mountWith(handler: () => void): VueWrapper {
  return mount(
    defineComponent({
      setup() {
        useSpaceKey(handler)
        return () => h('div', [h('input'), h('button'), h('p', { tabindex: 0 })])
      },
    }),
    { attachTo: document.body },
  )
}

function press(target: Element, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true, cancelable: true, ...init })
  target.dispatchEvent(event)
  return event
}

describe('useSpaceKey', () => {
  let wrapper: VueWrapper
  afterEach(() => wrapper.unmount())

  it('toggles on Space outside text fields and stops the page from scrolling', () => {
    const handler = vi.fn()
    wrapper = mountWith(handler)

    const event = press(wrapper.find('p').element)

    expect(handler).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(true)
  })

  it('ignores Space in text fields, on buttons, when held down and with modifiers', () => {
    const handler = vi.fn()
    wrapper = mountWith(handler)

    press(wrapper.find('input').element)
    press(wrapper.find('button').element)
    press(document.body, { repeat: true })
    press(document.body, { ctrlKey: true })
    press(document.body, { code: 'Enter', key: 'Enter' })

    expect(handler).not.toHaveBeenCalled()
  })

  it('stops listening when unmounted', () => {
    const handler = vi.fn()
    wrapper = mountWith(handler)
    wrapper.unmount()

    press(document.body)

    expect(handler).not.toHaveBeenCalled()
    wrapper = mountWith(vi.fn())
  })
})
