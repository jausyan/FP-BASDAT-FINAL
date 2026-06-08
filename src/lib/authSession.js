const AUTH_STORAGE_KEY = "ticketmu_auth_user"
const ADMIN_STORAGE_KEY = "ticketmu_admin_user"

export function getCurrentUser() {
  const raw = window.localStorage.getItem(AUTH_STORAGE_KEY)

  if (!raw) return null

  try {
    const parsed = JSON.parse(raw)
    if (!parsed?.id || !parsed?.username || !parsed?.email) return null
    return parsed
  } catch {
    return null
  }
}

export function setCurrentUser(user) {
  const session = {
    id: user.id,
    name: user.name ?? "",
    username: user.username,
    email: user.email,
    phone: user.phone ?? "",
  }

  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
}

export function clearCurrentUser() {
  window.localStorage.removeItem(AUTH_STORAGE_KEY)
}

// Admin Session Functions
export function getAdminUser() {
  const raw = window.sessionStorage.getItem(ADMIN_STORAGE_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (!parsed?.id || !parsed?.username) return null
    return parsed
  } catch {
    return null
  }
}

export function setAdminUser(user) {
  const session = {
    id: user.id,
    username: user.username,
    email: user.email,
    role: 'admin'
  }
  window.sessionStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(session))
}

export function clearAdminUser() {
  window.sessionStorage.removeItem(ADMIN_STORAGE_KEY)
}
