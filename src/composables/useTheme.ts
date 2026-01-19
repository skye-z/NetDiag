import { ref, computed, watch } from 'vue'
import { darkTheme } from 'naive-ui'

const isDark = ref(false)

export function useTheme() {
  const loadTheme = () => {
    const savedTheme = localStorage.getItem('netdiag-theme')
    if (savedTheme === 'dark') {
      isDark.value = true
    } else if (savedTheme === 'light') {
      isDark.value = false
    } else {
      isDark.value = window.matchMedia('(prefers-color-scheme: dark)').matches
    }
  }

  const toggleTheme = () => {
    isDark.value = !isDark.value
    localStorage.setItem('netdiag-theme', isDark.value ? 'dark' : 'light')
    document.documentElement.classList.toggle('dark', isDark.value)
  }

  const theme = computed(() => isDark.value ? darkTheme : null)

  watch(isDark, (newValue) => {
    document.documentElement.classList.toggle('dark', newValue)
  })

  return {
    isDark,
    theme,
    toggleTheme,
    loadTheme
  }
}
