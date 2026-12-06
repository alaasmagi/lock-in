/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'jsdom',
    env: {
      VITE_API_BASE_URL: 'https://api.test.local',
      VITE_KEYCLOAK_AUTHORITY: 'https://auth.test.local/realms/lock-in',
      VITE_KEYCLOAK_CLIENT_ID: 'lock-in-web',
    },
  },
})
