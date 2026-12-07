/** The TV's user code as Keycloak expects it: no spaces, upper case (e.g. WDJB-MJHT). */
export function normalizeUserCode(code: string): string {
  return code.replace(/\s+/g, '').toUpperCase()
}

/** Keycloak's device verification page for the realm, with the code from the TV filled in. */
export function deviceVerificationUrl(authority: string, code: string): string {
  return `${authority}/device?user_code=${encodeURIComponent(normalizeUserCode(code))}`
}
