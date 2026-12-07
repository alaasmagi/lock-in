import { playerDto, sourceDto, timerDto, todoDto } from '../test/fixtures'
import type { Board } from './boardStore'
import { activeTask, currentSource, heroTask, nextTasks } from './boardView'

const board = (patch: Partial<Board> = {}): Board => ({
  loaded: true,
  timer: timerDto(),
  player: playerDto(),
  todos: ['a', 'b', 'c', 'd', 'e'].map((id, index) => todoDto(id, index)),
  sources: [sourceDto('s1'), sourceDto('s2')],
  offsetMs: 0,
  connection: 'connected',
  ...patch,
})

describe('boardView', () => {
  it('finds the active task', () => {
    expect(activeTask(board({ timer: timerDto({ activeTodoId: 'c' }) }))?.id).toBe('c')
    expect(activeTask(board())).toBeNull()
  })

  it('titles the active task, or the first open task without one', () => {
    expect(heroTask(board({ timer: timerDto({ activeTodoId: 'c' }) }))?.id).toBe('c')
    expect(heroTask(board())?.id).toBe('a')
    expect(heroTask(board({ todos: [] }))).toBeNull()
  })

  it('lists the next 3 open tasks after the title task', () => {
    expect(nextTasks(board({ timer: timerDto({ activeTodoId: 'b' }) })).map((t) => t.id)).toEqual(['a', 'c', 'd'])
    expect(nextTasks(board()).map((t) => t.id)).toEqual(['b', 'c', 'd'])
    expect(nextTasks(board({ todos: [todoDto('a')] }))).toEqual([])
  })

  it('finds the selected source, or none', () => {
    expect(currentSource(board({ player: playerDto({ currentSourceId: 's2' }) }))?.title).toBe('Station s2')
    expect(currentSource(board({ player: playerDto({ currentSourceId: null }) }))).toBeNull()
    expect(currentSource(board({ player: playerDto({ currentSourceId: 'removed' }) }))).toBeNull()
  })
})
