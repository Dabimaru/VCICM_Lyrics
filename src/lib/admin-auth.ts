export const ADMIN_USERNAME = 'admin122026'
export const ADMIN_AUTH_EMAIL = `${ADMIN_USERNAME}@vcicm-lyrics.invalid`

export function getAuthEmailForUsername(username: string) {
  return `${username.trim().toLowerCase()}@vcicm-lyrics.invalid`
}
