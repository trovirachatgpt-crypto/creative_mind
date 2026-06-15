import { useAppStore } from '@/store/app-store'

export function authFetch(input: RequestInfo, init?: RequestInit) {
  const token = useAppStore.getState().token
  const headers = new Headers(init?.headers ?? {})
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  return fetch(input, { ...init, headers })
}
