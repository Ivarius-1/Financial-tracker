export default defineNuxtRouteMiddleware(async () => {
  const api = useApi()
  try {
    await api('/stats/summary')
  } catch {
    return navigateTo('/login')
  }
})
