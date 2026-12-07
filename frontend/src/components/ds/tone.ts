import type { IconName } from './Icon.vue'

export type Tone = 'success' | 'warning' | 'danger' | 'info'

export const TONE_ICON: Record<Tone, IconName> = {
  success: 'circle-check',
  warning: 'triangle-alert',
  danger: 'circle-x',
  info: 'info',
}
