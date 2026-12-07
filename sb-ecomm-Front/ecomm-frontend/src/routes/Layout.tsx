import { Link, Outlet } from 'react-router'
import { useAuth } from '../hooks/useAuth'

export default function Layout() {
  const { user, isAuthenticated, isLoading, isError, signout, isSigningOut } = useAuth()

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-lg font-semibold">
            E-Comm
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            {isLoading ? (
              <span className="text-gray-400">...</span>
            ) : isError ? (
              <span className="text-red-600">Can't reach the server</span>
            ) : isAuthenticated ? (
              <>
                <span>Hi, {user?.username}</span>
                <button
                  type="button"
                  onClick={() => signout()}
                  disabled={isSigningOut}
                  className="rounded border border-gray-300 px-3 py-1 hover:bg-gray-100 disabled:opacity-50"
                >
                  Sign out
                </button>
              </>
            ) : (
              <Link to="/login" className="rounded bg-gray-900 px-3 py-1 text-white hover:bg-gray-700">
                Log in
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
