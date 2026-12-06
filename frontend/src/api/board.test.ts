import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from './client'
import { deleteTodo, sendTimerCommand, setActiveTodo, updateTodo } from './board'
import type { TodoDto } from '../types/api'

vi.mock('./client', () => ({ apiRequest: vi.fn() }))

const todo: TodoDto = {
  id: 't1',
  concurrencyToken: 'c1',
  title: 'Write the spec',
  notes: 'Section 5',
  isDone: false,
  completedAt: null,
  sortOrder: 0,
  estimatedPomodoros: 3,
}

describe('board API', () => {
  beforeEach(() => vi.mocked(apiRequest).mockReset())

  it('updateTodo sends the editable fields with the todo token', async () => {
    await updateTodo(todo)

    expect(apiRequest).toHaveBeenCalledWith('PUT', '/api/v1/todos/t1', {
      body: { title: 'Write the spec', notes: 'Section 5', estimatedPomodoros: 3 },
      ifMatch: 'c1',
    })
  })

  it('deleteTodo sends the todo token', async () => {
    await deleteTodo(todo)

    expect(apiRequest).toHaveBeenCalledWith('DELETE', '/api/v1/todos/t1', { ifMatch: 'c1' })
  })

  it('timer commands post to their route with If-Match', async () => {
    await sendTimerCommand('skip', 'tt')

    expect(apiRequest).toHaveBeenCalledWith('POST', '/api/v1/timer/skip', { ifMatch: 'tt' })
  })

  it('setActiveTodo sends null to clear the active task', async () => {
    await setActiveTodo(null, 'tt')

    expect(apiRequest).toHaveBeenCalledWith('PUT', '/api/v1/timer/active-todo', { body: { todoId: null }, ifMatch: 'tt' })
  })
})
