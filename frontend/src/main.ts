import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './design-system/styles.css'
import './styles/base.css'
import App from './App.vue'
import { initMonitoring } from './monitoring'
import { router } from './router'
import { useAuthStore } from './stores/auth'

// Resolve the Keycloak session before the first route guard runs.
async function bootstrap(): Promise<void> {
  const app = createApp(App)
  initMonitoring(app)
  app.use(createPinia())
  await useAuthStore().init()
  app.use(router)
  app.mount('#app')
}

void bootstrap()
