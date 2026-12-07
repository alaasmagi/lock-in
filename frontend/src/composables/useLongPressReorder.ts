import { onBeforeUnmount, ref, type Ref } from 'vue'

const HOLD_MS = 450
const MOVE_TOLERANCE_PX = 8

/**
 * Mobile 03: long-press a row to pick it up, drag it over another row and let go to drop it there.
 * Rows carry data-reorder-id. A finger that moves before the hold time is a scroll and cancels the press.
 */
export function useLongPressReorder(list: Ref<HTMLElement | null>, onDrop: (movedId: string, targetId: string) => void) {
  const draggingId = ref<string | null>(null)
  let timer: ReturnType<typeof setTimeout> | null = null
  let start = { x: 0, y: 0 }
  let pressedId: string | null = null
  let overId: string | null = null

  function rowAt(x: number, y: number): string | null {
    const row = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-reorder-id]')
    return row && list.value?.contains(row) ? (row.dataset.reorderId ?? null) : null
  }

  function cancel(): void {
    if (timer) clearTimeout(timer)
    timer = null
    pressedId = null
  }

  function onTouchStart(event: TouchEvent, id: string): void {
    const touch = event.touches[0]
    if (!touch || event.touches.length > 1) return cancel()
    start = { x: touch.clientX, y: touch.clientY }
    pressedId = id
    timer = setTimeout(() => {
      draggingId.value = pressedId
      overId = pressedId
      timer = null
    }, HOLD_MS)
  }

  // Registered as non-passive so a picked-up row can stop the page from scrolling.
  function onTouchMove(event: TouchEvent): void {
    const touch = event.touches[0]
    if (!touch) return
    if (draggingId.value) {
      event.preventDefault()
      overId = rowAt(touch.clientX, touch.clientY) ?? overId
    } else if (Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > MOVE_TOLERANCE_PX) {
      cancel()
    }
  }

  function onTouchEnd(): void {
    const moved = draggingId.value
    draggingId.value = null
    cancel()
    if (moved && overId && moved !== overId) onDrop(moved, overId)
    overId = null
  }

  onBeforeUnmount(cancel)

  return { draggingId, onTouchStart, onTouchMove, onTouchEnd }
}
