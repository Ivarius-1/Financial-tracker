<script setup lang="ts">
const api = useApi()
async function logout() {
  await api('/auth/logout', { method: 'POST' }).catch(() => {})
  await navigateTo('/login')
}
</script>

<template>
  <header class="top">
    <div class="wrap">
      <b>Финансы</b>
      <NuxtLink to="/">Обзор</NuxtLink>
      <NuxtLink to="/operations">Операции</NuxtLink>
      <NuxtLink to="/accounts">Счета</NuxtLink>
      <NuxtLink to="/assistant">Помощник</NuxtLink>
      <button @click="logout">Выйти</button>
    </div>
  </header>
  <main class="wrap"><slot /></main>
</template>