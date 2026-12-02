<script setup lang="ts">
definePageMeta({ layout: false })
const api = useApi()
const mode = ref<'login' | 'reg'>('login')
const form = reactive({ name: '', email: '', password: '' })
const error = ref('')
const busy = ref(false)

async function submit() {
  error.value = ''
  busy.value = true
  try {
    if (mode.value === 'reg') {
      await api('/auth/reg', { method: 'POST', body: { name: form.name, email: form.email, password: form.password } })
    }
    await api('/auth/login', { method: 'POST', body: { email: form.email, password: form.password } })
    await navigateTo('/')
  } catch (e) {
    error.value = errText(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="auth panel">
    <h1 style="margin-top: 0">{{ mode === 'login' ? 'Вход' : 'Регистрация' }}</h1>
    <form @submit.prevent="submit">
      <label v-if="mode === 'reg'">Имя<input v-model="form.name" required maxlength="50" /></label>
      <label>Почта<input v-model="form.email" type="email" required autocomplete="email" /></label>
      <label>Пароль<input v-model="form.password" type="password" required minlength="4" autocomplete="current-password" /></label>
      <button class="btn" :disabled="busy">{{ mode === 'login' ? 'Войти' : 'Создать аккаунт' }}</button>
      <p v-if="error" class="err">{{ error }}</p>
    </form>
    <p class="empty" style="margin-bottom: 0">
      <a href="#" @click.prevent="mode = mode === 'login' ? 'reg' : 'login'">
        {{ mode === 'login' ? 'Нет аккаунта? Зарегистрироваться' : 'Уже есть аккаунт? Войти' }}
      </a>
    </p>
  </div>
</template>
