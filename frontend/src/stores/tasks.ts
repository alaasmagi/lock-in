import { ref } from 'vue'
import { defineStore } from 'pinia'
import {
  completeTodo,
  createTodo,
  deleteTodo,
  getDoneTodos,
  reopenTodo,
  reorderTodos,
  updateTodo,
} from '../api/board'
import { trackLocal } from '../realtime/localChanges'
import type { TodoDto } from '../types/api'

export const useTasksStore = defineStore('tasks', () => {
  const open = ref<TodoDto[]>([])
  // Loaded only when the completed list is first shown; null until then.
  const done = ref<TodoDto[] | null>(null)

  function find(id: string): TodoDto | undefined {
    return open.value.find((todo) => todo.id === id) ?? done.value?.find((todo) => todo.id === id)
  }

  function replace(todo: TodoDto): void {
    open.value = open.value.map((item) => (item.id === todo.id ? todo : item))
    if (done.value) done.value = done.value.map((item) => (item.id === todo.id ? todo : item))
  }

  /** TodosChanged carries only the open list, so a loaded completed list is refreshed with it. */
  async function applyOpen(list: TodoDto[]): Promise<void> {
    open.value = list
    if (done.value) await loadDone()
  }

  async function loadDone(): Promise<void> {
    done.value = await getDoneTodos()
  }

  async function add(title: string): Promise<void> {
    const trimmed = title.trim()
    if (!trimmed) return
    const created = await trackLocal('todos', () => createTodo(trimmed))
    if (!open.value.some((todo) => todo.id === created.id)) open.value = [...open.value, created]
  }

  async function rename(id: string, title: string): Promise<void> {
    const todo = find(id)
    const trimmed = title.trim()
    if (!todo || !trimmed || trimmed === todo.title) return
    replace(await trackLocal('todos', () => updateTodo({ ...todo, title: trimmed })))
  }

  async function remove(id: string): Promise<void> {
    const todo = find(id)
    if (!todo) return
    await trackLocal('todos', () => deleteTodo(todo))
    open.value = open.value.filter((item) => item.id !== id)
    if (done.value) done.value = done.value.filter((item) => item.id !== id)
  }

  async function complete(id: string): Promise<void> {
    const completed = await trackLocal('todos', () => completeTodo(id))
    open.value = open.value.filter((item) => item.id !== id)
    if (done.value) done.value = [completed, ...done.value.filter((item) => item.id !== id)]
  }

  async function reopen(id: string): Promise<void> {
    const reopened = await trackLocal('todos', () => reopenTodo(id))
    if (done.value) done.value = done.value.filter((item) => item.id !== id)
    open.value = [...open.value.filter((item) => item.id !== id), reopened]
  }

  /** Shows the new order at once and restores the previous one if the server rejects it. */
  async function reorder(ids: string[]): Promise<void> {
    const previous = open.value
    const byId = new Map(previous.map((todo) => [todo.id, todo]))
    open.value = ids.map((id) => byId.get(id)).filter((todo): todo is TodoDto => todo !== undefined)
    try {
      open.value = await trackLocal('todos', () => reorderTodos(ids))
    } catch (error) {
      open.value = previous
      throw error
    }
  }

  return { open, done, applyOpen, loadDone, add, rename, remove, complete, reopen, reorder }
})
