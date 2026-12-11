import { createRouter, createWebHistory, type RouteLocationNormalized } from 'vue-router'
import AppShell from '../components/layout/AppShell.vue'
import { useAuthStore } from '../stores/auth'

export const routes = [
  { path: '/sign-in', name: 'sign-in', component: () => import('../views/SignInView.vue') },
  // Public: what signed-out users see instead of the board.
  { path: '/welcome', name: 'landing', component: () => import('../views/LandingView.vue') },
  // Public: the privacy policy URL for Google Play.
  { path: '/privacy', name: 'privacy', component: () => import('../views/PrivacyView.vue') },
  {
    path: '/',
    component: AppShell,
    meta: { requiresAuth: true },
    children: [
      // Timer, Tasks and Music are the mobile tabs; on desktop all three show the board.
      { path: '', name: 'board', component: () => import('../views/BoardView.vue') },
      { path: 'tasks', name: 'tasks', component: () => import('../views/BoardView.vue') },
      { path: 'music', name: 'music', component: () => import('../views/BoardView.vue') },
      { path: 'settings', name: 'settings', component: () => import('../views/SettingsView.vue') },
      { path: 'link', name: 'link', component: () => import('../views/LinkView.vue') },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

/**
 * Signed-out users opening the board see the landing page; other private pages send them to sign in and back.
 * Signed-in users skip the sign-in page.
 */
export function authGuard(to: RouteLocationNormalized) {
  const auth = useAuthStore()
  if (to.name === 'board' && !auth.isAuthenticated) return { name: 'landing' }
  if (to.meta.requiresAuth && !auth.isAuthenticated) return { name: 'sign-in', query: { redirect: to.fullPath } }
  if (to.name === 'sign-in' && auth.isAuthenticated) return { name: 'board' }
  return true
}

export const router = createRouter({ history: createWebHistory(), routes })
router.beforeEach(authGuard)
