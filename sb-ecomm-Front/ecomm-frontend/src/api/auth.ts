import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { apiClient } from './client'
import type { components } from './types'

export type UserInfo = components['schemas']['UserInfoResponse']
export type LoginRequest = components['schemas']['LoginRequest']

export const authKeys = {
  user: ['auth', 'user'] as const,
}

export async function signin(credentials: LoginRequest): Promise<UserInfo> {
  const { data } = await apiClient.post<UserInfo>('/api/v1/auth/signin', credentials)
  return data
}

export async function signout(): Promise<void> {
  await apiClient.post('/api/v1/auth/signout')
}

// A 401 means "logged out" and resolves to null; any other failure (network, 5xx) throws.
export async function getCurrentUser(): Promise<UserInfo | null> {
  try {
    const { data } = await apiClient.get<UserInfo>('/api/v1/auth/user')
    return data
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) return null
    throw error
  }
}

export function useCurrentUser() {
  return useQuery({
    queryKey: authKeys.user,
    queryFn: getCurrentUser,
    retry: false,
    staleTime: 5 * 60_000,
  })
}

export function useSignin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: signin,
    // Ask the server who we are rather than trusting the signin body. Returning the promise
    // keeps the mutation pending until the user query has refreshed.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: authKeys.user }),
  })
}

export function useSignout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: signout,
    onSuccess: () => {
      // Drop everything user-specific (cart, addresses, orders), then record "logged out".
      queryClient.clear()
      queryClient.setQueryData(authKeys.user, null)
    },
  })
}
