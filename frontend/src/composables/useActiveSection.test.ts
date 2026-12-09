import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, type Ref } from 'vue'
import { mount, type VueWrapper } from '@vue/test-utils'
import { useActiveSection } from './useActiveSection'

const IDS = ['one', 'two', 'three']
const PAGE_HEIGHT = 5000

let tops: Record<string, number> = {}
let wrapper: VueWrapper

function mountWith(initialTops: Record<string, number>): Ref<string> {
  tops = initialTops
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return { top: tops[this.id] ?? 0 } as DOMRect
  })
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(PAGE_HEIGHT)
  vi.spyOn(window, 'scrollY', 'get').mockReturnValue(0)

  let active!: Ref<string>
  wrapper = mount(
    defineComponent({
      setup() {
        active = useActiveSection(IDS, 100)
        return () => h('div', IDS.map((id) => h('section', { id })))
      },
    }),
    { attachTo: document.body },
  )
  return active
}

function scroll(scrollY: number, newTops: Record<string, number>): void {
  tops = newTops
  vi.spyOn(window, 'scrollY', 'get').mockReturnValue(scrollY)
  window.dispatchEvent(new Event('scroll'))
}

describe('useActiveSection', () => {
  afterEach(() => {
    wrapper.unmount()
    vi.restoreAllMocks()
  })

  it('starts with the first section', () => {
    const active = mountWith({ one: 300, two: 900, three: 1500 })

    expect(active.value).toBe('one')
  })

  it('follows the last section that has scrolled past the offset', () => {
    const active = mountWith({ one: 300, two: 900, three: 1500 })

    scroll(800, { one: -500, two: 80, three: 700 })

    expect(active.value).toBe('two')
  })

  it('picks the last section at the bottom of the page', () => {
    const active = mountWith({ one: 300, two: 900, three: 1500 })

    scroll(PAGE_HEIGHT - window.innerHeight, { one: -900, two: -300, three: 400 })

    expect(active.value).toBe('three')
  })

  it('stops listening when unmounted', () => {
    const active = mountWith({ one: 300, two: 900, three: 1500 })
    wrapper.unmount()

    scroll(PAGE_HEIGHT - window.innerHeight, { one: -900, two: -300, three: 400 })

    expect(active.value).toBe('one')
    wrapper = mount({ render: () => null })
  })
})
