export interface AppConfig {
  apiBaseUrl: string
  keycloakAuthority: string
  keycloakClientId: string
  /** The web client's /link page, shown on the link screen without the scheme (e.g. lockin.example.com/link). */
  webLinkUrl: string
  /** Empty turns error reporting off (local development). */
  glitchtipDsn: string
}

export interface Env {
  EXPO_PUBLIC_API_BASE_URL?: string
  EXPO_PUBLIC_KEYCLOAK_AUTHORITY?: string
  EXPO_PUBLIC_KEYCLOAK_CLIENT_ID?: string
  EXPO_PUBLIC_WEB_LINK_URL?: string
  EXPO_PUBLIC_GLITCHTIP_DSN?: string
}

function required(env: Env, name: keyof Env): string {
  const value = env[name]?.trim()
  if (!value) {
    throw new Error(`${name} is not set. Copy .env.example to .env and set it.`)
  }
  return value
}

export function readConfig(env: Env): AppConfig {
  return {
    apiBaseUrl: required(env, 'EXPO_PUBLIC_API_BASE_URL').replace(/\/+$/, ''),
    keycloakAuthority: required(env, 'EXPO_PUBLIC_KEYCLOAK_AUTHORITY').replace(/\/+$/, ''),
    keycloakClientId: required(env, 'EXPO_PUBLIC_KEYCLOAK_CLIENT_ID'),
    webLinkUrl: required(env, 'EXPO_PUBLIC_WEB_LINK_URL').replace(/^https?:\/\//, '').replace(/\/+$/, ''),
    glitchtipDsn: env.EXPO_PUBLIC_GLITCHTIP_DSN?.trim() ?? '',
  }
}

// Expo inlines EXPO_PUBLIC_* only when each one is read by its full name.
export const config = readConfig({
  EXPO_PUBLIC_API_BASE_URL: process.env.EXPO_PUBLIC_API_BASE_URL,
  EXPO_PUBLIC_KEYCLOAK_AUTHORITY: process.env.EXPO_PUBLIC_KEYCLOAK_AUTHORITY,
  EXPO_PUBLIC_KEYCLOAK_CLIENT_ID: process.env.EXPO_PUBLIC_KEYCLOAK_CLIENT_ID,
  EXPO_PUBLIC_WEB_LINK_URL: process.env.EXPO_PUBLIC_WEB_LINK_URL,
  EXPO_PUBLIC_GLITCHTIP_DSN: process.env.EXPO_PUBLIC_GLITCHTIP_DSN,
})
