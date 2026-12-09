import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BoardSkeleton from './BoardSkeleton.vue'

describe('BoardSkeleton', () => {
  it('announces the loading board once for the whole group', () => {
    const wrapper = mount(BoardSkeleton, { props: { view: 'desktop' } })

    expect(wrapper.findAll('[role="status"]')).toHaveLength(1)
    expect(wrapper.get('[role="status"]').attributes('aria-busy')).toBe('true')
    expect(wrapper.text()).toContain('Loading your board…')
  })

  it('keeps the static card titles on desktop', () => {
    const wrapper = mount(BoardSkeleton, { props: { view: 'desktop' } })

    expect(wrapper.text()).toContain('Tasks')
    expect(wrapper.text()).toContain('Stations')
    expect(wrapper.find('.ring').exists()).toBe(true)
  })

  it.each([
    ['tasks', 'Tasks'],
    ['music', 'Music'],
  ] as const)('shows the %s tab title on mobile', (view, title) => {
    expect(mount(BoardSkeleton, { props: { view } }).get('h1').text()).toBe(title)
  })

  it('shows the smaller ring on the mobile timer tab', () => {
    const ring = mount(BoardSkeleton, { props: { view: 'timer' } }).get('.ring')

    expect(ring.attributes('style')).toContain('width: 236px')
  })
})
