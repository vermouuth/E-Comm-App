import { useCurrentUser, useSignin, useSignout } from '../api/auth'

export function useAuth() {
  const currentUser = useCurrentUser()
  const signinMutation = useSignin()
  const signoutMutation = useSignout()

  return {
    user: currentUser.data ?? null,
    isAuthenticated: !!currentUser.data,
    isLoading: currentUser.isPending,
    isError: currentUser.isError,

    signin: signinMutation.mutateAsync,
    isSigningIn: signinMutation.isPending,
    signinError: signinMutation.error,

    signout: signoutMutation.mutateAsync,
    isSigningOut: signoutMutation.isPending,
  }
}
