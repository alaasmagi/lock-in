import { onScopeDispose, ref, type Ref } from 'vue'

// Spec Section 7: desktop is 1280 px and up; everything narrower gets the mobile layout (decision r).
export const MOBILE_QUERY = '(max-width: 1279px)'

export function useIsMobile(): Ref<boolean> {
  const query = window.matchMedia(MOBILE_QUERY)
  const isMobile = ref(query.matches)
  const update = (event: MediaQueryListEvent) => (isMobile.value = event.matches)
  query.addEventListener('change', update)
  onScopeDispose(() => query.removeEventListener('change', update))
  return isMobile
}
