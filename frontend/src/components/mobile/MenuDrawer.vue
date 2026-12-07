<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useTheme } from '../../composables/useTheme'
import { useAuthStore } from '../../stores/auth'
import IconButton from '../ds/IconButton.vue'
import NavItem from '../ds/NavItem.vue'
import Switch from '../ds/Switch.vue'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: []; logout: [] }>()

const auth = useAuthStore()
const theme = useTheme()
const panel = ref<HTMLElement | null>(null)

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') emit('close')
}

watch(
  () => props.open,
  async (open) => {
    if (open) {
      window.addEventListener('keydown', onKeydown)
      await nextTick()
      panel.value?.querySelector<HTMLElement>('button')?.focus()
    } else {
      window.removeEventListener('keydown', onKeydown)
    }
  },
)
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div v-if="open" class="menu" @click.self="emit('close')">
    <aside ref="panel" class="menu__drawer" role="dialog" aria-modal="true" aria-labelledby="menu-title">
      <header class="menu__header">
        <h2 id="menu-title" class="menu__title">Menu</h2>
        <IconButton icon="x" label="Close menu" @click="emit('close')" />
      </header>
      <RouterLink v-slot="{ href, navigate, isExactActive }" :to="{ name: 'settings' }" custom>
        <NavItem icon="settings" :href="href" :active="isExactActive" @click="navigate($event), emit('close')">Settings</NavItem>
      </RouterLink>
      <RouterLink v-slot="{ href, navigate, isActive }" :to="{ name: 'link' }" custom>
        <NavItem icon="tv" :href="href" :active="isActive" @click="navigate($event), emit('close')">Link a TV</NavItem>
      </RouterLink>
      <span class="menu__spacer" />
      <Switch
        label="Dark mode"
        :model-value="theme === 'dark'"
        @update:model-value="(dark: boolean) => (theme = dark ? 'dark' : 'light')"
      />
      <div class="menu__user">
        <span class="ds-body-sm app-secondary">{{ auth.email }}</span>
        <IconButton icon="log-out" label="Sign out" @click="emit('logout')" />
      </div>
    </aside>
  </div>
</template>

<style scoped>
/* Figma: Client · Mobile / 06 Menu (decision i: Settings and Link a TV). */
.menu { position: fixed; inset: 0; z-index: 20; display: flex; justify-content: flex-end; background: var(--color-overlay-scrim); }
.menu__drawer { display: flex; flex-direction: column; gap: var(--space-2); width: 300px; max-width: 85vw; height: 100%; padding: max(var(--space-3), env(safe-area-inset-top)) var(--space-4) max(var(--space-8), env(safe-area-inset-bottom)); background: var(--color-bg-surface); }
.menu__header { display: flex; align-items: center; gap: var(--space-2); }
.menu__title { flex: 1; font-size: 18px; line-height: 24px; font-weight: 600; }
.menu__spacer { flex: 1; }
.menu__user { display: flex; align-items: center; gap: var(--space-2); }
.menu__user > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
