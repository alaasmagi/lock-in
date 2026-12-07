<script setup lang="ts">
import { useRoute } from 'vue-router'
import Button from '../components/ds/Button.vue'
import BrandMark from '../components/lockin/BrandMark.vue'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const route = useRoute()

function login(): void {
  const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') ? route.query.redirect : '/'
  auth.login(redirect)
}
</script>

<template>
  <main class="sign-in">
    <section class="app-card sign-in__card">
      <BrandMark size="md" />
      <div class="sign-in__copy">
        <h1 class="ds-h2">Sign in</h1>
        <p class="ds-body app-secondary">
          Sign in to sync your tasks, timer and music between this computer, your phone and the TV.
        </p>
      </div>
      <Button icon="arrow-right" full-width @click="login">Log in</Button>
    </section>
  </main>
</template>

<style scoped>
/* Figma: Client · Desktop / 01 Sign in. */
.sign-in { display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: var(--space-4); }
.sign-in__card { gap: var(--space-6); width: 420px; max-width: 100%; padding: var(--space-8); }
.sign-in__copy { display: flex; flex-direction: column; gap: var(--space-2); }
</style>
