<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import Badge from '../components/ds/Badge.vue'
import Button from '../components/ds/Button.vue'
import Icon, { type IconName } from '../components/ds/Icon.vue'
import BrandMark from '../components/lockin/BrandMark.vue'
import { useAuthStore } from '../stores/auth'

const CONTACT_EMAIL = 'aleksander@alaasmagi.dev'
const GITHUB_URL = 'https://github.com/alaasmagi/lock-in'
const GOOGLE_PLAY_URL = 'https://play.google.com/store/apps/details?id=dev.alaasmagi.lockin'

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'timer',
    title: 'A timer you can see from the couch',
    text: 'A big ring timer on the TV shows focus and breaks at a glance, with the task you are locked in on.',
  },
  {
    icon: 'list-todo',
    title: 'Tasks on every screen',
    text: 'Add, reorder and finish tasks on your laptop or phone. The TV always shows what is next.',
  },
  {
    icon: 'music',
    title: 'Focus music built in',
    text: 'Pick an internet radio station and it plays on the TV. Pause it from any device.',
  },
  {
    icon: 'smartphone',
    title: 'Your phone is the remote',
    text: 'Start, pause and skip from your phone or laptop. Every device stays in sync instantly.',
  },
  {
    icon: 'qr-code',
    title: 'Sign in without typing',
    text: 'The TV shows a code. Scan it with your phone and you are in. No remote keyboards.',
  },
  {
    icon: 'lock',
    title: 'Private by design',
    text: 'No ads, no tracking, data stored in the EU. Delete everything with one email.',
  },
]

const STEPS: { title: string; text: string }[] = [
  { title: 'Add your tasks', text: 'Write down what you want to get done today.' },
  { title: 'Link your TV', text: 'Open LockIn on Google TV and scan the code with your phone.' },
  { title: 'Press start and lock in', text: 'The timer, your task and the music take over the TV.' },
]

const UP_NEXT = ['Design the TV view in Figma', 'Set up Keycloak realm lock-in', 'Seed the music sources']

// The mockup ring in its own 234 px viewBox: a quarter of the focus phase has passed.
const RING = { size: 234, stroke: 6, progress: 0.25 }
const ringRadius = (RING.size - RING.stroke) / 2
const ringCircumference = 2 * Math.PI * ringRadius

const auth = useAuthStore()
const router = useRouter()

function openApp(): void {
  if (auth.isAuthenticated) void router.push({ name: 'board' })
  else auth.login('/')
}

function openGooglePlay(): void {
  window.open(GOOGLE_PLAY_URL, '_blank', 'noopener')
}
</script>

<template>
  <div class="landing">
    <header class="landing__nav landing__wrap">
      <BrandMark size="lg" />
      <span class="landing__spacer" />
      <nav class="landing__nav-links" aria-label="Page">
        <a href="#features" class="ds-label landing__nav-link">Features</a>
        <a href="#how-it-works" class="ds-label landing__nav-link">How it works</a>
        <RouterLink :to="{ name: 'privacy' }" class="ds-label landing__nav-link">Privacy</RouterLink>
        <Button v-if="!auth.isAuthenticated" variant="ghost" @click="auth.login('/')">Sign in</Button>
        <Button @click="openApp">Open LockIn</Button>
      </nav>
    </header>

    <main>
      <section class="landing__hero landing__wrap">
        <span class="landing__glow landing__glow--hero-accent" />
        <span class="landing__glow landing__glow--hero-violet" />

        <div class="landing__hero-copy">
          <Badge tone="accent" class="landing__pill"><Icon name="tv" :size="16" />Now on Google TV</Badge>
          <h1 class="landing__title">Lock in.</h1>
          <p class="landing__lead">Your tasks, a pomodoro timer and focus music on the TV, controlled from your phone.</p>
          <div class="landing__ctas">
            <Button icon="arrow-right" @click="openApp">Open LockIn</Button>
            <Button variant="secondary" icon="tv" @click="openGooglePlay">Get it on Google Play</Button>
          </div>
          <p class="ds-body-sm landing__muted">Free. No ads. Works in any browser.</p>
        </div>

        <div class="landing__visual" aria-hidden="true">
          <div class="landing__tv-wrap">
            <div data-theme="dark" class="tv">
              <div class="tv__screen">
                <span class="tv__glow tv__glow--accent" />
                <span class="tv__glow tv__glow--violet" />
                <BrandMark class="tv__logo" />
                <div class="tv__ring">
                  <svg :viewBox="`0 0 ${RING.size} ${RING.size}`">
                    <circle class="tv__ring-track" :cx="RING.size / 2" :cy="RING.size / 2" :r="ringRadius" :stroke-width="RING.stroke" />
                    <circle
                      class="tv__ring-progress"
                      :cx="RING.size / 2"
                      :cy="RING.size / 2"
                      :r="ringRadius"
                      :stroke-width="RING.stroke"
                      :stroke-dasharray="ringCircumference"
                      :stroke-dashoffset="ringCircumference * (1 - RING.progress)"
                    />
                    <circle class="tv__ring-knob" :cx="RING.size - RING.stroke / 2" :cy="RING.size / 2" r="4" stroke-width="2" />
                  </svg>
                  <div class="tv__readout">
                    <span class="tv__phase">Focus</span>
                    <span class="tv__time">18:42</span>
                    <span class="tv__small">ends at 10:25</span>
                  </div>
                </div>
                <div class="tv__task">
                  <span class="tv__label">Locked in on</span>
                  <span class="tv__task-title">Write the LockIn spec</span>
                  <span class="tv__bars">
                    <span class="tv__bar tv__bar--done" />
                    <span class="tv__bar tv__bar--current" />
                    <span class="tv__bar" />
                    <span class="tv__bar" />
                  </span>
                  <span class="tv__label tv__label--next">Up next</span>
                  <span v-for="task in UP_NEXT" :key="task" class="tv__small">○&nbsp;&nbsp;{{ task }}</span>
                </div>
              </div>
            </div>

            <div class="remote">
              <span class="remote__top">
                <Icon name="smartphone" :size="18" class="remote__icon" />
                <span class="ds-label-sm landing__muted">Remote</span>
              </span>
              <span class="remote__time">18:42</span>
              <span class="ds-body-sm app-secondary remote__task">Write the LockIn spec</span>
              <Button icon="pause" full-width tabindex="-1">Pause</Button>
            </div>
          </div>
        </div>
      </section>

      <section id="features" class="landing__section landing__section--features landing__wrap" aria-labelledby="features-title">
        <div class="landing__heading">
          <p class="ds-label-sm app-eyebrow">Features</p>
          <h2 id="features-title" class="ds-display">Everything you need to focus. Nothing else.</h2>
        </div>
        <ul class="landing__features">
          <li v-for="feature in FEATURES" :key="feature.title" class="landing__feature">
            <span class="landing__feature-icon"><Icon :name="feature.icon" /></span>
            <h3 class="ds-h3">{{ feature.title }}</h3>
            <p class="ds-body app-secondary">{{ feature.text }}</p>
          </li>
        </ul>
      </section>

      <section id="how-it-works" class="landing__section landing__wrap" aria-labelledby="how-it-works-title">
        <div class="landing__heading">
          <p class="ds-label-sm app-eyebrow">How it works</p>
          <h2 id="how-it-works-title" class="ds-display">Three steps to your first session.</h2>
        </div>
        <ol class="landing__steps">
          <li v-for="(step, index) in STEPS" :key="step.title" class="landing__step">
            <span class="landing__step-number">{{ index + 1 }}</span>
            <div class="landing__step-text">
              <h3 class="ds-h3">{{ step.title }}</h3>
              <p class="ds-body app-secondary">{{ step.text }}</p>
            </div>
          </li>
        </ol>
      </section>

      <div class="landing__cta-wrap landing__wrap">
        <section data-theme="dark" class="landing__cta" aria-labelledby="cta-title">
          <span class="landing__glow landing__glow--cta-accent" />
          <span class="landing__glow landing__glow--cta-violet" />
          <span class="landing__cta-symbol" aria-hidden="true" />
          <div class="landing__cta-copy">
            <h2 id="cta-title" class="landing__cta-title">Ready to lock in?</h2>
            <p class="landing__cta-text app-secondary">Start in the browser now. Add the TV app whenever you like.</p>
          </div>
          <Button icon="arrow-right" class="landing__cta-button" @click="openApp">Open LockIn</Button>
        </section>
      </div>
    </main>

    <footer class="landing__footer landing__wrap">
      <BrandMark size="lg" class="landing__footer-logo" />
      <p class="ds-body-sm landing__muted landing__copyright">© 2026 · alaasmagi.dev</p>
      <span class="landing__spacer" />
      <nav class="landing__footer-links" aria-label="Footer">
        <RouterLink :to="{ name: 'privacy' }" class="ds-body-sm landing__footer-link">Privacy</RouterLink>
        <a :href="`mailto:${CONTACT_EMAIL}`" class="ds-body-sm landing__footer-link">Contact</a>
        <a :href="GITHUB_URL" target="_blank" rel="noopener" class="ds-body-sm landing__footer-link">GitHub</a>
      </nav>
    </footer>
  </div>
</template>

<style scoped>
/* Figma: Landing / Desktop and Landing / Mobile (light and dark). Large type without a design-system class uses the
   Figma sizes. */
.landing { position: relative; overflow-x: clip; }
.landing__wrap { position: relative; width: min(1200px, 100% - 2 * var(--space-12)); margin-inline: auto; }
.landing__spacer { flex: 1; }
.landing__muted { color: var(--color-text-muted); }
.landing ul, .landing ol { margin: 0; padding: 0; list-style: none; }

.landing__glow { position: absolute; z-index: -1; border-radius: var(--radius-full); pointer-events: none; }
.landing__glow--hero-accent { top: -80px; left: 560px; width: 760px; height: 760px; background: color-mix(in srgb, var(--accent-500) 18%, transparent); filter: blur(228px); }
.landing__glow--hero-violet { top: 260px; left: 900px; width: 560px; height: 560px; background: color-mix(in srgb, var(--violet-700) 12%, transparent); filter: blur(168px); }

/* Nav */
.landing__nav { display: flex; align-items: center; gap: var(--space-8); padding-block: var(--space-6); }
.landing__nav-links { display: flex; align-items: center; gap: var(--space-8); }
.landing__nav-link { color: var(--color-text-secondary); text-decoration: none; }
.landing__nav-link:hover { color: var(--color-text-primary); }

/* Hero */
.landing__hero { isolation: isolate; display: flex; align-items: center; gap: var(--space-16); padding: 88px 0 120px; }
.landing__hero-copy { display: flex; flex-direction: column; align-items: flex-start; gap: 28px; width: 500px; flex-shrink: 0; }
.landing__pill { gap: var(--space-2); padding: 6px 14px; }
.landing__title { font-size: 104px; line-height: 104px; font-weight: 600; letter-spacing: -4px; }
.landing__lead { max-width: 480px; color: var(--color-text-secondary); font-size: 24px; line-height: 34px; }
.landing__ctas { display: flex; gap: var(--space-3); }

/* Hero visual: the TV is drawn in em at 16 px per Figma px, so the mobile frame can scale it with its width. */
.landing__visual { flex: 1; min-width: 0; padding-top: var(--space-5); }
.landing__tv-wrap { position: relative; }
.tv { width: 42.75em; padding: 0.75em; font-size: 16px; background: var(--color-bg-sunken); border-radius: 1.375em; box-shadow: var(--shadow-lg); }
.tv__screen { position: relative; height: 23.1875em; overflow: hidden; isolation: isolate; background: var(--color-bg-canvas); border-radius: 0.75em; color: var(--color-text-primary); }
.tv__glow { position: absolute; z-index: -1; border-radius: var(--radius-full); }
.tv__glow--accent { top: -6.9375em; left: -6.1875em; width: 24.75em; height: 24.75em; background: color-mix(in srgb, var(--accent-500) 30%, transparent); filter: blur(7.4375em); }
.tv__glow--violet { top: 11.5625em; left: 24.75em; width: 20.625em; height: 20.625em; background: color-mix(in srgb, var(--violet-700) 18%, transparent); filter: blur(6.1875em); }
.tv .tv__logo { position: absolute; top: 1.375em; left: 2.0625em; gap: 0.17em; }
.tv__logo :deep(.brand__mark) { width: 1.1875em; height: 1.1875em; }
.tv__logo :deep(.brand__wordmark) { font-size: 0.9375em; line-height: 1.28em; letter-spacing: -0.02em; }
.tv__ring { position: absolute; top: 5.1875em; left: 3.875em; width: 14.625em; height: 14.625em; }
.tv__ring svg { display: block; width: 100%; height: 100%; overflow: visible; }
.tv__ring circle { fill: none; }
.tv__ring-track { stroke: color-mix(in srgb, var(--color-text-primary) 8%, transparent); }
.tv__ring-progress { stroke: var(--color-accent-solid); transform: rotate(-90deg); transform-origin: center; }
.tv__ring-knob { fill: var(--color-text-primary); stroke: var(--color-accent-solid); }
.tv__readout { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.tv__phase { color: var(--color-accent-solid); font-size: 0.6445em; line-height: 1.2em; font-weight: 600; letter-spacing: 0.333em; text-transform: uppercase; }
.tv__time { font-size: 4.5117em; line-height: 1.2em; font-weight: 600; letter-spacing: -0.0286em; }
.tv__small { color: var(--color-text-secondary); font-size: 0.6445em; line-height: 1.2em; white-space: nowrap; }
.tv__task { position: absolute; top: 6.4375em; left: 22.875em; display: flex; flex-direction: column; gap: 0.4em; }
.tv__label { color: var(--color-text-muted); font-size: 0.4727em; line-height: 1.2em; font-weight: 600; letter-spacing: 0.182em; text-transform: uppercase; }
.tv__label--next { margin-top: 0.8em; }
.tv__task-title { font-size: 1.4609em; line-height: 1.2em; font-weight: 600; letter-spacing: -0.0147em; white-space: nowrap; }
.tv__bars { display: flex; gap: 0.1875em; margin-top: 0.6em; }
.tv__bar { width: 1.375em; height: 0.1875em; border-radius: var(--radius-full); background: color-mix(in srgb, var(--color-text-primary) 12%, transparent); }
.tv__bar--done { background: var(--color-accent-solid); }
.tv__bar--current { background: color-mix(in srgb, var(--color-accent-solid) 45%, transparent); }

.remote { position: absolute; top: 230px; left: 470px; display: flex; flex-direction: column; gap: var(--space-3); width: 240px; padding: var(--space-5); background: var(--color-bg-surface); border: var(--border-thin) solid var(--color-border-subtle); border-radius: var(--space-6); box-shadow: var(--shadow-lg); }
.remote__top { display: flex; align-items: center; gap: var(--space-2); }
.remote__icon { color: var(--color-accent-text); }
.remote__time { font-size: 48px; line-height: 57.6px; font-weight: 600; letter-spacing: -1.5px; }

/* Sections */
.landing__section { display: flex; flex-direction: column; gap: var(--space-12); padding-bottom: 120px; }
.landing__section--features { padding-top: var(--space-10); }
.landing__heading { display: flex; flex-direction: column; gap: var(--space-3); max-width: 720px; }
.landing__heading .ds-display { letter-spacing: -1.5px; }
.landing__features { display: grid; grid-template-columns: repeat(3, 1fr); align-items: start; gap: var(--space-12) var(--space-6); }
.landing__feature { display: flex; flex-direction: column; gap: 14px; padding: 28px; background: var(--color-bg-surface); border: var(--border-thin) solid var(--color-border-subtle); border-radius: var(--radius-xl); }
.landing__feature-icon { display: flex; align-items: center; justify-content: center; width: var(--space-12); height: var(--space-12); color: var(--color-accent-text); background: var(--color-accent-subtle); border-radius: var(--radius-lg); }
.landing__steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-6); }
.landing__step { display: flex; flex-direction: column; gap: 14px; padding-top: 28px; border-top: var(--border-thin) solid var(--color-border-default); }
.landing__step-number { color: var(--color-accent-solid); font-size: 56px; line-height: 67.2px; font-weight: 600; letter-spacing: -2px; }
.landing__step-text { display: flex; flex-direction: column; gap: 14px; }

/* CTA band */
.landing__cta { position: relative; isolation: isolate; display: flex; align-items: center; gap: var(--space-10); padding: var(--space-16); overflow: hidden; background: var(--color-bg-surface); border: var(--border-thin) solid var(--color-border-subtle); border-radius: 32px; color: var(--color-text-primary); }
.landing__glow--cta-accent { top: -200px; left: -120px; width: 560px; height: 560px; background: color-mix(in srgb, var(--accent-500) 40%, transparent); filter: blur(168px); }
.landing__glow--cta-violet { top: 40px; left: 820px; width: 520px; height: 520px; background: color-mix(in srgb, var(--violet-700) 30%, transparent); filter: blur(156px); }
.landing__cta-symbol { flex-shrink: 0; width: 120px; height: 120px; background: var(--color-accent-solid); mask: url('../assets/brand/symbol-accent.svg') center / contain no-repeat; }
.landing__cta-copy { display: flex; flex: 1; flex-direction: column; gap: 10px; }
.landing__cta-title { font-size: 48px; line-height: 57.6px; font-weight: 600; letter-spacing: -1.5px; }
.landing__cta-text { font-size: 20px; line-height: 24px; }
.landing__cta-button { flex-shrink: 0; }

/* Footer */
.landing__footer { display: flex; align-items: center; gap: var(--space-6); padding: 56px 0 var(--space-12); }
.landing__footer .landing__footer-logo { --brand-logo: 28px; }
.landing__footer-links { display: flex; gap: var(--space-6); }
.landing__footer-link { color: var(--color-text-secondary); text-decoration: none; }
.landing__footer-link:hover { color: var(--color-text-primary); }

/* Landing / Mobile: one column, below 1280 px like the rest of the client (decision r). */
@media (max-width: 1279px) {
  .landing__wrap { width: min(640px, 100% - 2 * var(--space-4)); }
  .landing__nav { padding-block: max(var(--space-3), env(safe-area-inset-top)) var(--space-3); }
  .landing__nav-links { display: none; }

  .landing__hero { flex-direction: column; align-items: stretch; gap: var(--space-5); padding: var(--space-8) 0 56px; }
  .landing__hero-copy { display: contents; }
  .landing__pill { align-self: flex-start; }
  .landing__title { font-size: 64px; line-height: 66px; letter-spacing: -2.5px; }
  .landing__lead { font-size: 18px; line-height: 27px; }
  .landing__ctas { flex-direction: column; }
  .landing__ctas .ds-button { width: 100%; }
  .landing__glow--hero-accent { top: 240px; left: 60px; width: 420px; height: 420px; filter: blur(126px); }
  .landing__glow--hero-violet { top: 420px; left: 180px; width: 300px; height: 300px; filter: blur(90px); }

  .landing__visual { padding: var(--space-2) 0 var(--space-10); }
  .landing__tv-wrap { container-type: inline-size; }
  .tv { width: 100%; font-size: calc(100cqw / 42.75); }
  .remote { top: 66%; right: var(--space-1); left: auto; gap: 6px; width: 134px; padding: 14px; border-radius: 18px; }
  .remote__top, .remote__task { display: none; }
  .remote__time { font-size: 30px; line-height: 36px; letter-spacing: -1px; }

  .landing__section { gap: var(--space-4); padding-bottom: 56px; }
  .landing__section--features { padding-top: 0; }
  .landing__heading { gap: var(--space-4); }
  .landing__heading .ds-display { letter-spacing: -1px; }
  .landing__features { grid-template-columns: 1fr; gap: var(--space-4); }
  .landing__feature { gap: 10px; padding: var(--space-5); border-radius: var(--radius-lg); }
  .landing__feature-icon { width: var(--space-10); height: var(--space-10); border-radius: var(--radius-md); }
  .landing__feature-icon .ds-icon { width: 20px; height: 20px; }
  .landing__steps { grid-template-columns: 1fr; gap: var(--space-5); margin-top: var(--space-1); }
  .landing__step { flex-direction: row; gap: var(--space-4); padding-top: 0; border-top: 0; }
  .landing__step-number { min-width: 23px; font-size: 40px; line-height: 44px; letter-spacing: -1.5px; }
  .landing__step-text { gap: var(--space-1); padding-top: var(--space-1); }

  .landing__cta-wrap { padding-bottom: var(--space-10); }
  .landing__cta { flex-direction: column; align-items: stretch; gap: var(--space-4); padding: var(--space-8) var(--space-6); border-radius: var(--space-6); }
  .landing__glow--cta-accent { top: -140px; left: -100px; width: 360px; height: 360px; filter: blur(108px); }
  .landing__glow--cta-violet { top: 160px; left: 180px; width: 300px; height: 300px; filter: blur(90px); }
  .landing__cta-symbol { width: 64px; height: 64px; }
  .landing__cta-copy { gap: var(--space-4); }
  .landing__cta-title { font-size: 30px; line-height: 36px; letter-spacing: -1px; }
  .landing__cta-text { font-size: 16px; line-height: 24px; }

  .landing__footer { flex-direction: column; align-items: flex-start; gap: var(--space-3); padding: var(--space-6) 0 var(--space-10); border-top: var(--border-thin) solid var(--color-border-subtle); }
  .landing__footer .landing__footer-logo { --brand-logo: 26px; }
  .landing__copyright { order: 3; }
  .landing__spacer { display: none; }
  .landing__footer-links { gap: var(--space-5); }
}
</style>
