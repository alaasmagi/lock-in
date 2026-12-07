import { ref, watch } from 'vue'

export type Theme = 'light' | 'dark'

// Same key and attribute as the design system's useTheme, so index.html can apply it before the first paint.
const STORAGE_KEY = 'ds-theme'

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Storage unavailable: fall back to the system preference.
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const theme = ref<Theme>(initialTheme())

watch(
  theme,
  (value) => {
    document.documentElement.dataset.theme = value
    try {
      localStorage.setItem(STORAGE_KEY, value)
    } catch {
      // Storage unavailable: the theme still applies for this visit.
    }
  },
  { immediate: true },
)

export function useTheme() {
  return theme
}
