<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import { useTheme } from '../../composables/useTheme'
import { reportError } from '../../monitoring'
import { useAuthStore } from '../../stores/auth'
import { useConnectionStore } from '../../stores/connection'
import IconButton from '../ds/IconButton.vue'
import NavItem from '../ds/NavItem.vue'
import Switch from '../ds/Switch.vue'
import BrandMark from '../lockin/BrandMark.vue'

const auth = useAuthStore()
const connection = useConnectionStore()
const theme = useTheme()

onMounted(() => connection.start().catch(reportError))
onBeforeUnmount(() => void connection.stop())

async function logout(): Promise<void> {
  await connection.stop()
  auth.logout()
}
</script>

<template>
  <div class="shell">
    <aside class="shell__sidebar">
      <BrandMark class="shell__brand" />
      <RouterLink v-slot="{ href, navigate, isExactActive }" to="/" custom>
        <NavItem icon="target" :href="href" :active="isExactActive" @click="navigate">Board</NavItem>
      </RouterLink>
      <RouterLink v-slot="{ href, navigate, isExactActive }" to="/settings" custom>
        <NavItem icon="settings" :href="href" :active="isExactActive" @click="navigate">Settings</NavItem>
      </RouterLink>
      <span class="shell__spacer" />
      <Switch
        label="Dark mode"
        :model-value="theme === 'dark'"
        @update:model-value="(dark: boolean) => (theme = dark ? 'dark' : 'light')"
      />
      <div class="shell__user">
        <span class="ds-body-sm app-secondary">{{ auth.email }}</span>
        <IconButton icon="log-out" label="Sign out" @click="logout" />
      </div>
    </aside>
    <main class="shell__main">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
/* Figma: Client · Desktop / 02–08, Sidebar (same shell as the admin UI). */
.shell { display: flex; min-height: 100vh; }
.shell__sidebar { position: sticky; top: 0; display: flex; flex-direction: column; gap: var(--space-1); width: 272px; height: 100vh; flex-shrink: 0; padding: var(--space-6) var(--space-5); background: var(--color-bg-surface); border-right: var(--border-thin) solid var(--color-border-default); }
.shell__brand { padding: 0 0 var(--space-6) var(--space-3); }
.shell__spacer { flex: 1; }
.shell__user { display: flex; align-items: center; gap: var(--space-2-5); padding-top: var(--space-3); }
.shell__user > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.shell__main { display: flex; flex-direction: column; gap: var(--space-6); flex: 1; min-width: 0; padding: var(--space-10) var(--space-12) var(--space-12); }
</style>
