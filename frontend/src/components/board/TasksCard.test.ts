import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import * as api from '../../api/board'
import { useConnectionStore } from '../../stores/connection'
import { useTasksStore } from '../../stores/tasks'
import { useTimerStore } from '../../stores/timer'
import { timerDto, todoDto } from '../../test/fixtures'
import TasksCard from './TasksCard.vue'

vi.mock('../../api/board')
vi.mock('../../monitoring', () => ({ reportError: vi.fn() }))

async function setup(ids: string[]) {
  setActivePinia(createPinia())
  await useTasksStore().applyOpen(ids.map((id) => todoDto(id)))
  useTimerStore().apply(timerDto({ activeTodoId: 'a' }))
  return mount(TasksCard)
}

describe('TasksCard', () => {
  beforeEach(() => vi.resetAllMocks())

  it('adds a task on Enter and clears the field', async () => {
    const wrapper = await setup([])
    vi.mocked(api.createTodo).mockResolvedValue(todoDto('n'))
    const input = wrapper.find('input')

    await input.setValue('Write tests')
    await input.trigger('keydown', { key: 'Enter' })

    expect(api.createTodo).toHaveBeenCalledWith('Write tests')
    expect((input.element as HTMLInputElement).value).toBe('')
  })

  it('shows the empty state without open tasks', async () => {
    const wrapper = await setup([])

    expect(wrapper.text()).toContain('Nothing to lock in on yet')
    expect(wrapper.find('.ds-badge').text()).toBe('0 open')
  })

  it.each([
    ['down', 'a', 'c', ['b', 'c', 'a']],
    ['up', 'c', 'a', ['c', 'a', 'b']],
  ])('dragging a task %s drops it on the target position', async (_, from, to, expected) => {
    const wrapper = await setup(['a', 'b', 'c'])
    vi.mocked(api.reorderTodos).mockResolvedValue(expected.map((id) => todoDto(id)))
    const rows = wrapper.findAll('li')
    const index = (id: string) => ['a', 'b', 'c'].indexOf(id)

    await rows[index(from)]!.trigger('dragstart')
    await rows[index(to)]!.trigger('drop')

    expect(api.reorderTodos).toHaveBeenCalledWith(expected)
  })

  it('marks the active task and disables changes while offline', async () => {
    const wrapper = await setup(['a', 'b'])
    expect(wrapper.findAll('.todo-row')[0]!.classes()).toContain('todo-row--active')

    useConnectionStore().status = 'reconnecting'
    await wrapper.vm.$nextTick()

    expect(wrapper.find('input').attributes('disabled')).toBeDefined()
    expect(wrapper.find('li').attributes('draggable')).toBe('false')
  })

  it('lists completed tasks behind the toggle', async () => {
    const wrapper = await setup(['a'])
    useTasksStore().done = [todoDto('d', { isDone: true, title: 'Done one' })]
    await wrapper.vm.$nextTick()

    const toggle = wrapper.find('.tasks__completed')
    expect(toggle.text()).toBe('Completed (1)')
    expect(wrapper.text()).not.toContain('Done one')

    await toggle.trigger('click')
    expect(wrapper.text()).toContain('Done one')
  })
})
