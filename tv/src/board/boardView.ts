import type { MusicSourceDto, TodoDto } from '../api/types'
import type { Board } from './boardStore'

const NEXT_TASK_COUNT = 3

export function activeTask(board: Board): TodoDto | null {
  const id = board.timer?.activeTodoId
  return id ? (board.todos.find((todo) => todo.id === id) ?? null) : null
}

/** The big title: the active task, or without one the first open task. */
export function heroTask(board: Board): TodoDto | null {
  return activeTask(board) ?? board.todos[0] ?? null
}

/** The next 3 open tasks after the title task, in the list order the server sends. */
export function nextTasks(board: Board): TodoDto[] {
  const heroId = heroTask(board)?.id
  return board.todos.filter((todo) => todo.id !== heroId).slice(0, NEXT_TASK_COUNT)
}

export function currentSource(board: Board): MusicSourceDto | null {
  const id = board.player?.currentSourceId
  return id ? (board.sources.find((source) => source.id === id) ?? null) : null
}
