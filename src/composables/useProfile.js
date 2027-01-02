import { computed, onMounted, ref } from 'vue'
import { useAuth } from './useAuth'
import { updateOwnPassword, updateOwnProfile } from '../services/authService'

export function useProfile(onSave = () => {}) {
  const { token, user, roleName, setSession, fetchUser } = useAuth()

  const savingProfile = ref(false)
  const profileError = ref('')
  const profileSaved = ref(false)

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

  async function saveProfile() {
    profileError.value = ''
    profileSaved.value = false
    savingProfile.value = true
    try {
      const res = await updateOwnProfile({
        name: String(profile.value.name || '').trim(),
        email: String(profile.value.email || '').trim(),
        phone: String(profile.value.phone || '').trim() || null,
        department: String(profile.value.title || '').trim() || null,
      })
      if (res?.user) {
        setSession(token.value, res.user)
        profile.value = buildFromUser(res.user)
      }
      savedProfile.value = { ...profile.value }
      profileSaved.value = true
      onSave(profile.value)
    } catch (err) {
      profileError.value = err.message || 'Unable to save profile.'
    } finally {
      savingProfile.value = false
    }
  }

  async function changePassword(currentPassword, newPassword) {
    await updateOwnPassword({
      current_password: currentPassword,
      password: newPassword,
    })
  }

  return {
    profile,
    profileChanged,
    savingProfile,
    profileError,
    profileSaved,
    saveProfile,
    changePassword,
  }
}
