<script setup lang="ts">
import { RouterLink } from 'vue-router'
import Icon, { type IconName } from '../ds/Icon.vue'

const TABS: { name: string; label: string; icon: IconName }[] = [
  { name: 'board', label: 'Timer', icon: 'timer' },
  { name: 'tasks', label: 'Tasks', icon: 'list-todo' },
  { name: 'music', label: 'Music', icon: 'music' },
]
</script>

<template>
  <nav class="tab-bar" aria-label="Board">
    <RouterLink
      v-for="tab in TABS"
      :key="tab.name"
      v-slot="{ href, navigate, isExactActive }"
      :to="{ name: tab.name }"
      custom
    >
      <a :href="href" :class="['tab-bar__tab', { 'tab-bar__tab--active': isExactActive }]" :aria-current="isExactActive ? 'page' : undefined" @click="navigate">
        <span class="tab-bar__icon"><Icon :name="tab.icon" :size="22" /></span>
        {{ tab.label }}
      </a>
    </RouterLink>
  </nav>
</template>

<style scoped>
/* Figma: LockIn / Mobile tab bar. The bottom padding covers the home indicator. */
.tab-bar { position: fixed; right: 0; bottom: 0; left: 0; z-index: 5; display: flex; padding: var(--space-2) var(--space-4) max(var(--space-2), env(safe-area-inset-bottom)); background: var(--color-bg-surface); border-top: var(--border-thin) solid var(--color-border-default); }
.tab-bar__tab { display: flex; flex: 1; flex-direction: column; align-items: center; gap: var(--space-1); color: var(--color-text-secondary); font-size: 12px; line-height: 16px; font-weight: 500; letter-spacing: 0.06em; text-decoration: none; }
.tab-bar__tab:focus-visible { outline: var(--border-thick) solid var(--color-focus-ring); outline-offset: 2px; border-radius: var(--radius-md); }
.tab-bar__icon { display: inline-flex; align-items: center; justify-content: center; width: 56px; height: 32px; border-radius: var(--radius-full); }
.tab-bar__tab--active { color: var(--color-accent-text); }
.tab-bar__tab--active .tab-bar__icon { background: var(--color-accent-subtle); }
</style>
