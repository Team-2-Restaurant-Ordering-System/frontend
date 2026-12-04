import { computed, ref } from 'vue'

export function useProfile(onSave = () => {}) {
  const profile = ref({ name: 'Marcus Vance', email: 'marcus.vance@savorytable.com', title: 'Head Floor Manager', phone: '+1 (415) 555-0138' })
  const savedProfile = ref({ ...profile.value })
  const profileChanged = computed(() => Object.keys(profile.value).some((key) => profile.value[key] !== savedProfile.value[key]))

  function saveProfile() {
    savedProfile.value = { ...profile.value }
    onSave(profile.value)
  }

  return { profile, profileChanged, saveProfile }
}