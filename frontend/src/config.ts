export interface AppConfig {
  apiBaseUrl: string
  keycloakAuthority: string
  keycloakClientId: string
  /** Empty turns error reporting off (local development). */
  glitchtipDsn: string
}

type Env = Partial<Record<keyof ImportMetaEnv, string>>

function required(env: Env, name: keyof ImportMetaEnv): string {
  const value = env[name]?.trim()
  if (!value) {
    throw new Error(`${name} is not set. Copy .env.example to .env and set it.`)
  }
  return value
}

export function readConfig(env: Env): AppConfig {
  return {
    apiBaseUrl: required(env, 'VITE_API_BASE_URL').replace(/\/+$/, ''),
    keycloakAuthority: required(env, 'VITE_KEYCLOAK_AUTHORITY').replace(/\/+$/, ''),
    keycloakClientId: required(env, 'VITE_KEYCLOAK_CLIENT_ID'),
    glitchtipDsn: env.VITE_GLITCHTIP_DSN?.trim() ?? '',
  }
}

export const config = readConfig(import.meta.env)
