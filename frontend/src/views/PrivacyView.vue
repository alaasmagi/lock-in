<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import Button from '../components/ds/Button.vue'
import Icon, { type IconName } from '../components/ds/Icon.vue'
import BrandMark from '../components/lockin/BrandMark.vue'
import { useActiveSection } from '../composables/useActiveSection'
import { useIsMobile } from '../composables/useIsMobile'
import { useAuthStore } from '../stores/auth'

const CONTACT_EMAIL = 'aleksander@alaasmagi.dev'

const POINTS: { icon: IconName; title: string; text: string }[] = [
  { icon: 'lock', title: 'No ads, no tracking', text: 'LockIn has no analytics, no advertising and never sells your data.' },
  { icon: 'globe', title: 'Your data stays in the EU', text: 'Everything is stored on servers in Germany and Finland.' },
  { icon: 'trash', title: 'Delete it any time', text: 'Email us and we delete your account and all your data.' },
]

const SECTIONS: { id: string; title: string; paragraphs: string[] }[] = [
  {
    id: 'who-we-are',
    title: 'Who we are',
    paragraphs: [
      `LockIn is a personal project by Aleksander Laasmägi (alaasmagi.dev), based in Estonia. He is the controller of your personal data. Contact: ${CONTACT_EMAIL}.`,
    ],
  },
  {
    id: 'what-we-collect',
    title: 'What we collect',
    paragraphs: [
      'Account data from sign-in: your name, email address and account ID.',
      'What you create in LockIn: tasks, pomodoro settings, the timer state, completed focus sessions, the selected music station and volume.',
      'Technical data: IP address and request logs for security and rate limiting, and error reports when something breaks.',
    ],
  },
  {
    id: 'how-we-use-it',
    title: 'How we use it',
    paragraphs: [
      'Only to run LockIn: to show your tasks and timer on all your devices, to keep them in sync, to keep the service secure and to fix errors. We do not profile you and we do not use your data for advertising.',
    ],
  },
  {
    id: 'music-streams',
    title: 'Music streams',
    paragraphs: [
      'Music comes directly from third-party internet radio stations such as SomaFM and Radio Paradise. Your TV connects to them directly, so they can see your IP address. Their own privacy policies apply.',
    ],
  },
  {
    id: 'cookies-and-local-storage',
    title: 'Cookies and local storage',
    paragraphs: [
      'We use only what is needed to keep you signed in: a session cookie and sign-in tokens stored in your browser or securely on your TV. No tracking or analytics cookies.',
    ],
  },
  {
    id: 'where-your-data-is-stored',
    title: 'Where your data is stored',
    paragraphs: [
      'On servers rented from Hetzner in Germany and Finland. Sign-in is handled by our own Keycloak server in the same place. Error reports go to our own GlitchTip server.',
    ],
  },
  {
    id: 'how-long-we-keep-it',
    title: 'How long we keep it',
    paragraphs: [
      'Your account data and content are kept until you delete your account. Request logs and error reports are kept for a short period and then deleted.',
    ],
  },
  {
    id: 'your-rights',
    title: 'Your rights',
    paragraphs: [
      'Under the GDPR you can access, correct, export or delete your data, and object to or restrict how it is used. Email us and we will reply within 30 days. You can also complain to the Estonian Data Protection Inspectorate (aki.ee).',
    ],
  },
  {
    id: 'changes-to-this-policy',
    title: 'Changes to this policy',
    paragraphs: [
      'If we change this policy, we update the date at the top. For important changes we show a notice in the app.',
    ],
  },
]

// A section counts as current once its heading is within this distance from the top of the viewport.
const ACTIVE_OFFSET = 120

const auth = useAuthStore()
const router = useRouter()
const isMobile = useIsMobile()
const activeId = useActiveSection(
  SECTIONS.map((section) => section.id),
  ACTIVE_OFFSET,
)
const tocOpen = ref(false)

// Figma: Desktop 09 uses Desktop/H3 and Body/Large, Mobile 10 uses Mobile/H2 and Body/Default.
const headingClass = computed(() => (isMobile.value ? 'ds-h2' : 'ds-h3'))
const bodyClass = computed(() => (isMobile.value ? 'ds-body' : 'ds-body-lg'))
</script>

<template>
  <div class="privacy">
    <header class="privacy__top-bar">
      <BrandMark size="lg" />
      <span class="privacy__spacer" />
      <Button v-if="!isMobile" variant="ghost" @click="router.push({ name: 'board' })">Open board</Button>
      <Button v-if="!auth.isAuthenticated" @click="auth.login('/')">Sign in</Button>
    </header>

    <div class="privacy__body">
      <nav v-if="!isMobile" class="privacy__toc" aria-labelledby="privacy-toc-title">
        <p id="privacy-toc-title" class="ds-label-sm privacy__toc-title">On this page</p>
        <a
          v-for="section in SECTIONS"
          :key="section.id"
          :href="`#${section.id}`"
          :class="['ds-body-sm', 'privacy__toc-link', { 'privacy__toc-link--active': section.id === activeId }]"
          :aria-current="section.id === activeId ? 'location' : undefined"
        >
          {{ section.title }}
        </a>
      </nav>

      <article class="privacy__content">
        <header class="privacy__header">
          <p class="ds-label-sm app-eyebrow">Legal</p>
          <h1 class="ds-h1">Privacy policy</h1>
          <p :class="[isMobile ? 'ds-body-sm' : 'ds-body', 'privacy__muted']">Last updated 9 December 2026</p>
          <p :class="[bodyClass, 'app-secondary']">
            This policy explains what data LockIn collects when you use the web app and the TV app, why, and what you can
            do about it.
          </p>
        </header>

        <nav v-if="isMobile" class="privacy__toc-box" aria-label="On this page">
          <button
            type="button"
            class="ds-label privacy__toc-toggle"
            :aria-expanded="tocOpen"
            aria-controls="privacy-toc-list"
            @click="tocOpen = !tocOpen"
          >
            <span>On this page</span>
            <Icon :name="tocOpen ? 'chevron-up' : 'chevron-down'" :size="20" />
          </button>
          <div v-if="tocOpen" id="privacy-toc-list" class="privacy__toc-list">
            <a
              v-for="section in SECTIONS"
              :key="section.id"
              :href="`#${section.id}`"
              class="ds-body-sm privacy__toc-link"
              @click="tocOpen = false"
            >
              {{ section.title }}
            </a>
          </div>
        </nav>

        <ul class="privacy__points">
          <li v-for="point in POINTS" :key="point.title" class="privacy__point">
            <span class="privacy__point-icon"><Icon :name="point.icon" :size="20" /></span>
            <p class="ds-label">{{ point.title }}</p>
            <p class="ds-body-sm app-secondary">{{ point.text }}</p>
          </li>
        </ul>

        <section v-for="section in SECTIONS" :id="section.id" :key="section.id" class="privacy__section">
          <h2 :class="headingClass">{{ section.title }}</h2>
          <p v-for="paragraph in section.paragraphs" :key="paragraph" :class="[bodyClass, 'app-secondary']">
            {{ paragraph }}
          </p>
        </section>
      </article>
    </div>

    <footer class="privacy__footer">
      <p class="ds-body-sm privacy__muted">© 2026 LockIn · alaasmagi.dev</p>
      <template v-if="!isMobile">
        <span class="privacy__spacer" />
        <RouterLink :to="{ name: 'privacy' }" class="ds-body-sm privacy__footer-link privacy__footer-link--active">
          Privacy
        </RouterLink>
        <a :href="`mailto:${CONTACT_EMAIL}`" class="ds-body-sm privacy__footer-link">Contact</a>
      </template>
    </footer>
  </div>
</template>

<style scoped>
/* Figma: Client · Desktop / 09 Privacy, Client · Mobile / 10 Privacy. */
.privacy { display: flex; flex-direction: column; min-height: 100vh; }
.privacy__spacer { flex: 1; }
.privacy__muted { color: var(--color-text-muted); }

.privacy__top-bar { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-5) var(--space-12); background: var(--color-bg-surface); border-bottom: var(--border-thin) solid var(--color-border-subtle); }

.privacy__body { display: flex; justify-content: center; gap: var(--space-20); flex: 1; padding: calc(var(--space-16) + var(--space-2)) var(--space-12) var(--space-24); }
.privacy__toc { position: sticky; top: var(--space-6); align-self: flex-start; display: flex; flex-direction: column; gap: var(--space-2); width: 240px; flex-shrink: 0; }
.privacy__toc-title { color: var(--color-text-muted); text-transform: uppercase; letter-spacing: 0.06em; }
.privacy__toc-link { padding: var(--space-1-5) 0 var(--space-1-5) var(--space-3); color: var(--color-text-secondary); text-decoration: none; border-left: var(--border-thick) solid var(--color-border-subtle); }
.privacy__toc-link:hover { color: var(--color-text-primary); }
.privacy__toc-link--active, .privacy__toc-link--active:hover { color: var(--color-accent-text); border-left-color: var(--color-accent-solid); }

.privacy__content { display: flex; flex-direction: column; gap: var(--space-12); width: 760px; min-width: 0; }
.privacy__header { display: flex; flex-direction: column; gap: var(--space-3); }

.privacy__points { display: flex; gap: var(--space-4); margin: 0; padding: 0; list-style: none; }
.privacy__point { display: flex; flex-direction: column; gap: var(--space-2); flex: 1; padding: var(--space-5); background: var(--color-bg-surface); border: var(--border-thin) solid var(--color-border-subtle); border-radius: var(--radius-lg); }
.privacy__point-icon { display: flex; align-items: center; justify-content: center; width: var(--space-10); height: var(--space-10); margin-bottom: var(--space-2); color: var(--color-accent-text); background: var(--color-accent-subtle); border-radius: var(--radius-md); }

.privacy__section { display: flex; flex-direction: column; gap: var(--space-3); scroll-margin-top: var(--space-6); }

.privacy__footer { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-6) var(--space-12); border-top: var(--border-thin) solid var(--color-border-subtle); }
.privacy__footer-link { color: var(--color-text-secondary); text-decoration: none; }
.privacy__footer-link--active { color: var(--color-accent-text); }

/* Mobile 10: one column, capped at 640 px like the rest of the client below 1280 px (decision r). */
@media (max-width: 1279px) {
  .privacy__top-bar { gap: var(--space-2); padding: max(var(--space-3), env(safe-area-inset-top)) var(--space-4) var(--space-3); }
  .privacy__body { padding: var(--space-8) var(--space-4) var(--space-12); }
  .privacy__content { gap: var(--space-8); width: 640px; }
  .privacy__header { gap: var(--space-2); }
  .privacy__points { flex-direction: column; gap: var(--space-3); }
  .privacy__footer { padding: var(--space-6) var(--space-4); }
}

.privacy__toc-box { display: flex; flex-direction: column; background: var(--color-bg-surface); border: var(--border-thin) solid var(--color-border-default); border-radius: var(--radius-md); }
.privacy__toc-toggle { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); padding: calc(var(--space-3) + var(--space-0-5)) var(--space-4); color: var(--color-text-primary); background: none; border: 0; border-radius: inherit; cursor: pointer; text-align: left; }
.privacy__toc-list { display: flex; flex-direction: column; gap: var(--space-2); padding: 0 var(--space-4) var(--space-4); }
</style>
