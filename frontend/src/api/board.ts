import { apiRequest } from './client'
import type { PlayerDto, SettingsDto, SettingsValues, StateDto, TimerDto, TodoDto } from '../types/api'

export type TimerCommand = 'start' | 'pause' | 'resume' | 'skip' | 'reset'

export const getState = () => apiRequest<StateDto>('GET', '/api/v1/state')

export const getDoneTodos = () => apiRequest<TodoDto[]>('GET', '/api/v1/todos?done=true')

export const createTodo = (title: string) => apiRequest<TodoDto>('POST', '/api/v1/todos', { body: { title } })

export const updateTodo = (todo: TodoDto) =>
  apiRequest<TodoDto>('PUT', `/api/v1/todos/${todo.id}`, {
    body: { title: todo.title, notes: todo.notes, estimatedPomodoros: todo.estimatedPomodoros },
    ifMatch: todo.concurrencyToken,
  })

export const deleteTodo = (todo: TodoDto) =>
  apiRequest<void>('DELETE', `/api/v1/todos/${todo.id}`, { ifMatch: todo.concurrencyToken })

export const completeTodo = (id: string) => apiRequest<TodoDto>('POST', `/api/v1/todos/${id}/complete`)

export const reopenTodo = (id: string) => apiRequest<TodoDto>('POST', `/api/v1/todos/${id}/reopen`)

export const reorderTodos = (ids: string[]) => apiRequest<TodoDto[]>('PUT', '/api/v1/todos/order', { body: { ids } })

export const updateSettings = (values: SettingsValues, concurrencyToken: string | null) =>
  apiRequest<SettingsDto>('PUT', '/api/v1/settings', { body: values, ifMatch: concurrencyToken })

export const sendTimerCommand = (command: TimerCommand, concurrencyToken: string) =>
  apiRequest<TimerDto>('POST', `/api/v1/timer/${command}`, { ifMatch: concurrencyToken })

export const setActiveTodo = (todoId: string | null, concurrencyToken: string) =>
  apiRequest<TimerDto>('PUT', '/api/v1/timer/active-todo', { body: { todoId }, ifMatch: concurrencyToken })

export const selectSource = (sourceId: string, concurrencyToken: string) =>
  apiRequest<PlayerDto>('PUT', '/api/v1/player/source', { body: { sourceId }, ifMatch: concurrencyToken })

export const playMusic = (concurrencyToken: string) =>
  apiRequest<PlayerDto>('POST', '/api/v1/player/play', { ifMatch: concurrencyToken })

export const pauseMusic = (concurrencyToken: string) =>
  apiRequest<PlayerDto>('POST', '/api/v1/player/pause', { ifMatch: concurrencyToken })

export const setVolume = (volume: number, concurrencyToken: string) =>
  apiRequest<PlayerDto>('PUT', '/api/v1/player/volume', { body: { volume }, ifMatch: concurrencyToken })
