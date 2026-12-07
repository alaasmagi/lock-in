import { readConfig } from './config'

const env = {
  EXPO_PUBLIC_API_BASE_URL: 'https://api.example.com/',
  EXPO_PUBLIC_KEYCLOAK_AUTHORITY: 'https://auth.example.com/realms/lock-in/',
  EXPO_PUBLIC_KEYCLOAK_CLIENT_ID: 'lock-in-tv',
}

describe('readConfig', () => {
  it('reads the values and strips trailing slashes from URLs', () => {
    expect(readConfig(env)).toEqual({
      apiBaseUrl: 'https://api.example.com',
      keycloakAuthority: 'https://auth.example.com/realms/lock-in',
      keycloakClientId: 'lock-in-tv',
      glitchtipDsn: '',
    })
  })

  it('reads the optional GlitchTip DSN', () => {
    expect(readConfig({ ...env, EXPO_PUBLIC_GLITCHTIP_DSN: ' https://key@glitchtip.example.com/1 ' }).glitchtipDsn).toBe(
      'https://key@glitchtip.example.com/1',
    )
  })

  it.each(['EXPO_PUBLIC_API_BASE_URL', 'EXPO_PUBLIC_KEYCLOAK_AUTHORITY', 'EXPO_PUBLIC_KEYCLOAK_CLIENT_ID'] as const)(
    'throws when %s is missing or blank',
    (name) => {
      expect(() => readConfig({ ...env, [name]: undefined })).toThrow(name)
      expect(() => readConfig({ ...env, [name]: '  ' })).toThrow(name)
    },
  )
})
