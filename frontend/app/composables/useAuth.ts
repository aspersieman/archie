import type { RecordModel } from 'pocketbase'
import { parsePocketBaseError } from '~/utils/pocketbaseErrorHandler'

export const useAuth = () => {
  const { pb, user } = usePocketbase()
  const toast = useToast()

  const isLoggedIn = computed(() => pb.authStore.isValid)
  const token = computed(() => pb.authStore.token)
  const { getFileUrl } = usePocketbaseFiles()

  const avatarUrl = computed(() =>
    user.value ? getFileUrl(user.value as RecordModel, 'avatar') : null
  )

  const signOut = async () => {
    pb.authStore.clear()
    return navigateTo('/login')
  }

  const login = async (email: string, password: string) => {
    try {
      await pb.collection('users').authWithPassword(email, password)
      await navigateTo('/')
      return true
    } catch (error) {
      const parsed = parsePocketBaseError(error, 'login')
      toast.add({
        title: parsed.title,
        description: parsed.message,
        color: 'error'
      })
      return false
    }
  }

  const register = async (
    email: string,
    password: string,
    name: string
  ) => {
    try {
      await pb.collection('users').create({
        email,
        password,
        passwordConfirm: password,
        name
      })
      await pb.collection('users').authWithPassword(email, password)
      await navigateTo('/')
      return true
    } catch (error) {
      const parsed = parsePocketBaseError(error, 'register')
      toast.add({
        title: parsed.title,
        description: parsed.message,
        color: 'error'
      })
      return false
    }
  }

  return {
    user,
    isLoggedIn,
    avatarUrl,
    token,
    signOut,
    login,
    register
  }
}