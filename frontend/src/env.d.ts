interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
  readonly VITE_KEYCLOAK_AUTHORITY: string
  readonly VITE_KEYCLOAK_CLIENT_ID: string
  readonly VITE_GLITCHTIP_DSN: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
