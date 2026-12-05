import { useAuth } from '../state/auth'

const BASE = (import.meta.env.VITE_API_URL as string | undefined) || '/api'

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = useAuth.getState().token
  const headers: Record<string, string> = { ...(options.headers as Record<string, string> | undefined) }
  const isForm = options.body instanceof FormData
  if (!isForm && options.body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(BASE + path, { ...options, headers })
  } catch {
    throw new ApiError('Could not reach the Scale server. Is the backend running?', 0)
  }

  if (!response.ok) {
    let detail = 'Something went wrong. Please try again.'
    try {
      const data = await response.json()
      if (typeof data?.detail === 'string') detail = data.detail
      else if (Array.isArray(data?.detail) && data.detail[0]?.msg) detail = data.detail[0].msg
    } catch {
      /* keep default message */
    }
    if (response.status === 401 && token) {
      const { logout } = useAuth.getState()
      logout()
    }
    throw new ApiError(detail, response.status)
  }

  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

async function requestBlob(path: string, body: unknown, signal?: AbortSignal): Promise<Blob> {
  const token = useAuth.getState().token
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(BASE + path, { method: 'POST', headers, body: JSON.stringify(body), signal })
  } catch {
    throw new ApiError('Could not reach the Scale server. Is the backend running?', 0)
  }

  if (!response.ok) {
    let detail = 'Something went wrong. Please try again.'
    try {
      const data = await response.json()
      if (typeof data?.detail === 'string') detail = data.detail
    } catch {
      /* keep default message */
    }
    if (response.status === 401 && token) {
      const { logout } = useAuth.getState()
      logout()
    }
    throw new ApiError(detail, response.status)
  }

  return response.blob()
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body: body === undefined ? undefined : JSON.stringify(body) }),
  upload: <T>(path: string, form: FormData) => request<T>(path, { method: 'POST', body: form }),
  postBlob: (path: string, body: unknown, signal?: AbortSignal) => requestBlob(path, body, signal),
}
