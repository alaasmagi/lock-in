<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { useBrowserAudio } from '../../composables/useBrowserAudio'
import { useIsMobile } from '../../composables/useIsMobile'
import { useTheme } from '../../composables/useTheme'
import { reportError } from '../../monitoring'
import { useAuthStore } from '../../stores/auth'
import { useConnectionStore } from '../../stores/connection'
import IconButton from '../ds/IconButton.vue'
import NavItem from '../ds/NavItem.vue'
import Switch from '../ds/Switch.vue'
import BrandMark from '../lockin/BrandMark.vue'
import MenuDrawer from '../mobile/MenuDrawer.vue'
import MobileTabBar from '../mobile/MobileTabBar.vue'

const auth = useAuthStore()
const connection = useConnectionStore()
const theme = useTheme()
const route = useRoute()
const isMobile = useIsMobile()
const menuOpen = ref(false)
// The Timer, Tasks and Music tabs are the board; Mobile 07/08 (Settings, Link a TV) have no tab bar.
const onBoard = computed(() => ['board', 'tasks', 'music'].includes(String(route.name)))

watch(() => route.fullPath, () => (menuOpen.value = false))
useBrowserAudio()

onMounted(() => connection.start().catch(reportError))
onBeforeUnmount(() => void connection.stop())

async function logout(): Promise<void> {
  await connection.stop()
  auth.logout()
}
</script>

<template>
  <div v-if="isMobile" :class="['m-shell', { 'm-shell--tabs': onBoard }]">
    <header class="m-shell__top-bar">
      <RouterLink :to="{ name: 'board' }" class="m-shell__brand"><BrandMark size="md" compact /></RouterLink>
      <IconButton icon="menu" label="Open menu" :aria-expanded="menuOpen" @click="menuOpen = true" />
    </header>
    <main class="m-shell__main">
      <RouterView />
    </main>
    <MobileTabBar v-if="onBoard" />
    <MenuDrawer :open="menuOpen" @close="menuOpen = false" @logout="logout" />
  </div>
  <div v-else class="shell">
    <aside class="shell__sidebar">
      <BrandMark class="shell__brand" />
      <RouterLink v-slot="{ href, navigate }" to="/" custom>
        <NavItem icon="target" :href="href" :active="onBoard" @click="navigate">Board</NavItem>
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
/* Figma: Client · Mobile / 02–08, Top bar; below 1280 px the column is capped at 640 px (decision r). */
.m-shell { min-height: 100vh; }
.m-shell__top-bar { position: sticky; top: 0; z-index: 5; display: flex; align-items: center; justify-content: space-between; padding: max(var(--space-3), env(safe-area-inset-top)) var(--space-4) var(--space-3); background: var(--color-bg-surface); border-bottom: var(--border-thin) solid var(--color-border-default); }
.m-shell__brand { color: inherit; text-decoration: none; }
.m-shell__main { display: flex; flex-direction: column; gap: var(--space-4); max-width: 640px; margin: 0 auto; padding: var(--space-6) var(--space-4); }
.m-shell--tabs .m-shell__main { padding-bottom: calc(var(--space-24) + env(safe-area-inset-bottom)); }
.shell__main { display: flex; flex-direction: column; gap: var(--space-6); flex: 1; min-width: 0; padding: var(--space-10) var(--space-12) var(--space-12); }
</style>
