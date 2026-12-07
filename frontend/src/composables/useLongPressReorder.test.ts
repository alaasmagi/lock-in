import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, ref } from 'vue'
import { useLongPressReorder } from './useLongPressReorder'

function touch(x: number, y: number) {
  return { touches: [{ clientX: x, clientY: y }], preventDefault: vi.fn() } as unknown as TouchEvent
}

describe('useLongPressReorder', () => {
  let list: HTMLUListElement

  beforeEach(() => {
    vi.useFakeTimers()
    list = document.createElement('ul')
    list.innerHTML = '<li data-reorder-id="a"></li><li data-reorder-id="b"></li><li data-reorder-id="c"></li>'
    document.body.append(list)
    // jsdom has no layout: map y = 0/100/200 to rows a/b/c.
    document.elementFromPoint = vi.fn((_: number, y: number) => list.children[Math.floor(y / 100)] ?? null)
  })

  afterEach(() => {
    list.remove()
    vi.useRealTimers()
  })

  function setup() {
    const onDrop = vi.fn()
    const scope = effectScope()
    const api = scope.run(() => useLongPressReorder(ref(list), onDrop))!
    return { onDrop, api }
  }

  it('a long press picks the row up and dropping it over another row reorders', () => {
    const { onDrop, api } = setup()

    api.onTouchStart(touch(10, 10), 'a')
    vi.advanceTimersByTime(450)
    expect(api.draggingId.value).toBe('a')

    const move = touch(10, 250)
    api.onTouchMove(move)
    expect(move.preventDefault).toHaveBeenCalled()

    api.onTouchEnd()
    expect(onDrop).toHaveBeenCalledWith('a', 'c')
    expect(api.draggingId.value).toBeNull()
  })

  it('moving before the hold time is a scroll and cancels the press', () => {
    const { onDrop, api } = setup()

    api.onTouchStart(touch(10, 10), 'a')
    const scroll = touch(10, 60)
    api.onTouchMove(scroll)
    vi.advanceTimersByTime(450)
    api.onTouchEnd()

    expect(api.draggingId.value).toBeNull()
    expect(scroll.preventDefault).not.toHaveBeenCalled()
    expect(onDrop).not.toHaveBeenCalled()
  })

  it('a short tap or dropping on the same row does nothing', () => {
    const { onDrop, api } = setup()

    api.onTouchStart(touch(10, 10), 'a')
    vi.advanceTimersByTime(200)
    api.onTouchEnd()

    api.onTouchStart(touch(10, 10), 'a')
    vi.advanceTimersByTime(450)
    api.onTouchMove(touch(10, 20))
    api.onTouchEnd()

    expect(onDrop).not.toHaveBeenCalled()
  })
})
