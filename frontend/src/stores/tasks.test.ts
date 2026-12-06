import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import * as api from '../api/board'
import { todoDto } from '../test/fixtures'
import { useTasksStore } from './tasks'

vi.mock('../api/board')

function ids(list: { id: string }[] | null): string[] | null {
  return list ? list.map((todo) => todo.id) : null
}

describe('tasks store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
  })

  it('add trims the title, ignores blank input and appends the created task once', async () => {
    const store = useTasksStore()
    await store.applyOpen([todoDto('a')])
    vi.mocked(api.createTodo).mockResolvedValue(todoDto('b'))

    await store.add('   ')
    await store.add('  New task  ')

    expect(api.createTodo).toHaveBeenCalledTimes(1)
    expect(api.createTodo).toHaveBeenCalledWith('New task')
    expect(ids(store.open)).toEqual(['a', 'b'])
  })

  it('add does not duplicate a task the TodosChanged event already delivered', async () => {
    const store = useTasksStore()
    vi.mocked(api.createTodo).mockImplementation(async () => {
      await store.applyOpen([todoDto('a')])
      return todoDto('a')
    })

    await store.add('Task a')

    expect(ids(store.open)).toEqual(['a'])
  })

  it('rename sends the new title with the other fields unchanged', async () => {
    const store = useTasksStore()
    const original = todoDto('a', { notes: 'keep', estimatedPomodoros: 2 })
    await store.applyOpen([original])
    vi.mocked(api.updateTodo).mockResolvedValue({ ...original, title: 'Renamed', concurrencyToken: 'new' })

    await store.rename('a', ' Renamed ')

    expect(api.updateTodo).toHaveBeenCalledWith({ ...original, title: 'Renamed' })
    expect(store.open[0]?.concurrencyToken).toBe('new')
  })

  it('rename skips blank and unchanged titles', async () => {
    const store = useTasksStore()
    await store.applyOpen([todoDto('a')])

    await store.rename('a', '  ')
    await store.rename('a', 'Task a')

    expect(api.updateTodo).not.toHaveBeenCalled()
  })

  it('remove deletes with the task token and drops it locally', async () => {
    const store = useTasksStore()
    await store.applyOpen([todoDto('a'), todoDto('b')])

    await store.remove('a')

    expect(api.deleteTodo).toHaveBeenCalledWith(todoDto('a'))
    expect(ids(store.open)).toEqual(['b'])
  })

  it('complete moves the task to the top of a loaded completed list', async () => {
    const store = useTasksStore()
    vi.mocked(api.getDoneTodos).mockResolvedValue([todoDto('old', { isDone: true })])
    await store.applyOpen([todoDto('a'), todoDto('b')])
    await store.loadDone()
    vi.mocked(api.completeTodo).mockResolvedValue(todoDto('a', { isDone: true }))

    await store.complete('a')

    expect(ids(store.open)).toEqual(['b'])
    expect(ids(store.done)).toEqual(['a', 'old'])
  })

  it('reopen moves the task to the end of the open list', async () => {
    const store = useTasksStore()
    vi.mocked(api.getDoneTodos).mockResolvedValue([todoDto('d', { isDone: true })])
    await store.applyOpen([todoDto('a')])
    await store.loadDone()
    vi.mocked(api.reopenTodo).mockResolvedValue(todoDto('d'))

    await store.reopen('d')

    expect(ids(store.open)).toEqual(['a', 'd'])
    expect(ids(store.done)).toEqual([])
  })

  it('reorder shows the new order at once and takes the server result', async () => {
    const store = useTasksStore()
    await store.applyOpen([todoDto('a'), todoDto('b'), todoDto('c')])
    let duringRequest: string[] | null = null
    vi.mocked(api.reorderTodos).mockImplementation(async () => {
      duringRequest = ids(store.open)
      return [todoDto('c'), todoDto('a'), todoDto('b')]
    })

    await store.reorder(['c', 'a', 'b'])

    expect(duringRequest).toEqual(['c', 'a', 'b'])
    expect(api.reorderTodos).toHaveBeenCalledWith(['c', 'a', 'b'])
    expect(ids(store.open)).toEqual(['c', 'a', 'b'])
  })

  it('reorder restores the previous order when the server rejects it', async () => {
    const store = useTasksStore()
    await store.applyOpen([todoDto('a'), todoDto('b')])
    vi.mocked(api.reorderTodos).mockRejectedValue(new Error('422'))

    await expect(store.reorder(['b', 'a'])).rejects.toThrow()
    expect(ids(store.open)).toEqual(['a', 'b'])
  })

  it('applyOpen refreshes the completed list only once it has been loaded', async () => {
    const store = useTasksStore()
    vi.mocked(api.getDoneTodos).mockResolvedValue([])

    await store.applyOpen([todoDto('a')])
    expect(api.getDoneTodos).not.toHaveBeenCalled()

    await store.loadDone()
    await store.applyOpen([])
    expect(api.getDoneTodos).toHaveBeenCalledTimes(2)
  })
})
