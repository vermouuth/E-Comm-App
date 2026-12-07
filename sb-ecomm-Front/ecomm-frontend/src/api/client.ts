import axios from 'axios'

// Auth is an HttpOnly cookie held by the browser, so every request must send credentials.
// There is no token to read or attach from JS.
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
})

// For these calls a 401 is an expected answer (logged out / bad credentials), handled by
// the caller. Redirecting on them would loop on app load or hide the login error.
const EXPECTED_401_PATHS = ['/api/v1/auth/user', '/api/v1/auth/signin']

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const url = error.config?.url ?? ''
      const { pathname, search } = window.location
      const isExpected = EXPECTED_401_PATHS.some((path) => url.startsWith(path))

      if (!isExpected && pathname !== '/login') {
        window.location.assign(`/login?from=${encodeURIComponent(pathname + search)}`)
      }
    }
    return Promise.reject(error)
  },
)
