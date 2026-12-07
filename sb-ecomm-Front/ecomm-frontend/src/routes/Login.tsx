import axios from 'axios'
import { useState, type SubmitEvent } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import { useAuth } from '../hooks/useAuth'

// Only follow same-origin paths so `from` can't be used as an open redirect.
function safeRedirect(from: string | null): string {
  return from && from.startsWith('/') && !from.startsWith('//') ? from : '/'
}

export default function Login() {
  const [searchParams] = useSearchParams()
  const from = safeRedirect(searchParams.get('from'))
  const { isAuthenticated, signin, isSigningIn, signinError } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  if (isAuthenticated) return <Navigate to={from} replace />

  const errorMessage = !signinError
    ? null
    : axios.isAxiosError(signinError) && signinError.response?.status === 401
      ? 'Invalid username or password.'
      : 'Something went wrong. Please try again.'

  // On success the user query refreshes, isAuthenticated flips, and <Navigate> above runs.
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    signin({ username, password }).catch(() => {
      // Surfaced through signinError.
    })
  }

  return (
    <section className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold">Log in</h1>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-sm">
          Username
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
            className="mt-1 w-full rounded border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
            className="mt-1 w-full rounded border border-gray-300 px-3 py-2"
          />
        </label>
        {errorMessage && (
          <p role="alert" className="text-sm text-red-600">
            {errorMessage}
          </p>
        )}
        <button
          type="submit"
          disabled={isSigningIn}
          className="w-full rounded bg-gray-900 px-3 py-2 text-white hover:bg-gray-700 disabled:opacity-50"
        >
          {isSigningIn ? 'Signing in...' : 'Log in'}
        </button>
      </form>
    </section>
  )
}
