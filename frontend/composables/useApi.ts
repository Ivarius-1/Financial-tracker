export const useApi = () => {
  return async function api<T = any>(url: string, opts: Record<string, any> = {}): Promise<T> {
    try {
      return await $fetch<T>('/api' + url, opts)
    } catch (e: any) {
      const authRoute = url.startsWith('/auth') || url.startsWith('/token')
      if (e?.statusCode === 401 && !authRoute) {
        try {
          await $fetch('/api/token/refresh', { method: 'POST' })
          return await $fetch<T>('/api' + url, opts)
        } catch {
          await navigateTo('/login')
        }
      }
      throw e
    }
  }
}

export function errText(e: any): string {
  const m = e?.data?.message
  if (Array.isArray(m)) return m.join('. ')
  return m || 'Не удалось выполнить запрос'
}

export const rub = (v: string | number) =>
  new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' }).format(Number(v))

export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' })
