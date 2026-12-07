import { onBeforeUnmount, onMounted } from 'vue'

// Space already types or presses these, so it only toggles the timer elsewhere.
function handlesSpaceItself(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(target.tagName)
}

export function useSpaceKey(handler: () => void): void {
  function onKeydown(event: KeyboardEvent): void {
    if (event.code !== 'Space' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    if (handlesSpaceItself(event.target)) return
    event.preventDefault()
    handler()
  }

  onMounted(() => window.addEventListener('keydown', onKeydown))
  onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
}
