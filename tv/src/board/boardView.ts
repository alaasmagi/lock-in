import type { MusicSourceDto, TodoDto } from '../api/types'
import type { Board } from './boardStore'

const NEXT_TASK_COUNT = 3

export function activeTask(board: Board): TodoDto | null {
  const id = board.timer?.activeTodoId
  return id ? (board.todos.find((todo) => todo.id === id) ?? null) : null
}

/** The open tasks after the active one, in the list order the server sends. */
export function nextTasks(board: Board): TodoDto[] {
  const activeId = board.timer?.activeTodoId
  return board.todos.filter((todo) => todo.id !== activeId).slice(0, NEXT_TASK_COUNT)
}

export function currentSource(board: Board): MusicSourceDto | null {
  const id = board.player?.currentSourceId
  return id ? (board.sources.find((source) => source.id === id) ?? null) : null
}
