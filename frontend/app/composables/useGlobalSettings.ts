export const useGlobalSettings = () => {
  const { pb } = usePocketbase()
  const signupsAllowed = useState<boolean>('signups-allowed', () => true)

  const fetchSettings = async () => {
    try {
      const settings = await pb
        .collection('global_settings')
        .getFirstListItem('')
      signupsAllowed.value = !!settings.allow_signups
    } catch (error) {
      console.error('Failed to load global settings:', error)
      signupsAllowed.value = false
    }
  }

  return { signupsAllowed, fetchSettings }
}
