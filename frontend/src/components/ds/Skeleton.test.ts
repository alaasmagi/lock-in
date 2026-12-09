import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import Skeleton from './Skeleton.vue'

describe('Skeleton', () => {
  it('renders a decorative line by default', () => {
    const el = mount(Skeleton).find('span')

    expect(el.classes()).toEqual(['ds-skeleton', 'ds-skeleton--line'])
    expect(el.attributes('aria-hidden')).toBe('true')
  })

  it('takes the shape and turns numeric sizes into pixels', () => {
    const el = mount(Skeleton, { props: { shape: 'block', width: 72, height: '50%' } }).find('span')

    expect(el.classes()).toContain('ds-skeleton--block')
    expect(el.attributes('style')).toContain('width: 72px')
    expect(el.attributes('style')).toContain('height: 50%')
  })
})
