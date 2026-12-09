import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/** The id of the section at the top of the viewport, for an "On this page" list. */
export function useActiveSection(ids: string[], offset: number): Ref<string> {
  const active = ref(ids[0] ?? '')

  function update(): void {
    // At the bottom the last sections can no longer reach the top, so the last one wins.
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1) {
      active.value = ids[ids.length - 1] ?? ''
      return
    }
    const passed = ids.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= offset)
    active.value = passed[passed.length - 1] ?? ids[0] ?? ''
  }

  onMounted(() => {
    window.addEventListener('scroll', update, { passive: true })
    update()
  })
  onBeforeUnmount(() => window.removeEventListener('scroll', update))
  return active
}
