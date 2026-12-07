import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { todoDto } from '../../test/fixtures'
import TodoRow from './TodoRow.vue'

describe('TodoRow', () => {
  it('clicking the title edits it inline; Enter saves the draft', async () => {
    const wrapper = mount(TodoRow, { props: { todo: todoDto('a', { title: 'Old' }) }, attachTo: document.body })

    await wrapper.find('.todo-row__title').trigger('click')
    const input = wrapper.find('input.ds-field__input')
    expect(document.activeElement).toBe(input.element)
    expect(wrapper.text()).toContain('Enter to save · Esc to cancel')

    await input.setValue('New')
    await input.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('rename')).toEqual([['New']])
    expect(wrapper.find('input.ds-field__input').exists()).toBe(false)
    wrapper.unmount()
  })

  it('Esc cancels the edit without saving', async () => {
    const wrapper = mount(TodoRow, { props: { todo: todoDto('a') } })

    await wrapper.find('.todo-row__title').trigger('click')
    await wrapper.find('input.ds-field__input').trigger('keydown', { key: 'Escape' })

    expect(wrapper.emitted('rename')).toBeUndefined()
    expect(wrapper.find('input.ds-field__input').exists()).toBe(false)
  })

  it('shows the Active badge for the active task and the set-active button otherwise', async () => {
    const active = mount(TodoRow, { props: { todo: todoDto('a'), active: true } })
    expect(active.find('.ds-badge').text()).toBe('Active')
    expect(active.find('[aria-label="Set as active task"]').exists()).toBe(false)

    const other = mount(TodoRow, { props: { todo: todoDto('b') } })
    await other.find('[aria-label="Set as active task"]').trigger('click')
    expect(other.emitted('setActive')).toHaveLength(1)
  })

  it('a done task is struck through, cannot be edited or made active, and the checkbox reopens it', async () => {
    const wrapper = mount(TodoRow, { props: { todo: todoDto('a', { isDone: true }) } })

    expect(wrapper.classes()).toContain('todo-row--done')
    await wrapper.find('.todo-row__title').trigger('click')
    expect(wrapper.find('input.ds-field__input').exists()).toBe(false)
    expect(wrapper.find('[aria-label="Set as active task"]').exists()).toBe(false)

    await wrapper.find('input[type="checkbox"]').setValue(false)
    expect(wrapper.emitted('toggle')).toHaveLength(1)
  })

  it('shows the pomodoro estimate only when it is set', () => {
    expect(mount(TodoRow, { props: { todo: todoDto('a') } }).find('.todo-row__pomodoros').exists()).toBe(false)
    expect(
      mount(TodoRow, { props: { todo: todoDto('a', { estimatedPomodoros: 3 }) } }).find('.todo-row__pomodoros').text(),
    ).toBe('3')
  })
})
