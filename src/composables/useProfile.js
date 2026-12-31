import { computed, onMounted, ref } from 'vue'
import { useAuth } from './useAuth'

export function useProfile(onSave = () => {}) {
  const { user, roleName, fetchUser } = useAuth()

  const buildFromUser = (u) => ({
    name: u?.name || '',
    email: u?.email || '',
    title: u?.department || (roleName.value ? `${roleName.value.charAt(0).toUpperCase() + roleName.value.slice(1)}` : ''),
    phone: u?.phone || '',
    role: u?.role?.name || roleName.value || '',
    status: u?.status || 'active',
  })

  const profile = ref(buildFromUser(user.value))
  const savedProfile = ref({ ...profile.value })
  const profileChanged = computed(() =>
    Object.keys(profile.value).some((key) => profile.value[key] !== savedProfile.value[key]),
  )

  onMounted(async () => {
    const current = await fetchUser(true)
    if (current) {
      profile.value = buildFromUser(current)
      savedProfile.value = { ...profile.value }
    }
  })

  function saveProfile() {
    savedProfile.value = { ...profile.value }
    onSave(profile.value)
  }

  return { profile, profileChanged, saveProfile }
}
