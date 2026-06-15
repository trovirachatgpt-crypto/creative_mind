import type { AuthUser } from '@/store/app-store'

interface SessionUser extends AuthUser {
  employeeId?: string
}

const sessionStore = new Map<string, SessionUser>()

export function createSession(token: string, user: SessionUser) {
  sessionStore.set(token, user)
}

export function getSessionUser(request: Request | { headers: Headers } | { headers: { get: (name: string) => string | null }}) {
  const authHeader = request.headers.get('authorization') || request.headers.get('Authorization')
  if (!authHeader) return null
  const match = authHeader.match(/^Bearer\s+(.+)$/i)
  if (!match) return null
  const token = match[1]
  return sessionStore.get(token) ?? null
}

export function requireSessionUser(request: Request | { headers: Headers } | { headers: { get: (name: string) => string | null }}) {
  const user = getSessionUser(request)
  if (!user) {
    throw new Error('Unauthorized')
  }
  return user
}

export function deleteSession(token: string) {
  sessionStore.delete(token)
}
