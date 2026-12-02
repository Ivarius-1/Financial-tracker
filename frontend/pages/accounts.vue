<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
const api = useApi()
const accounts = ref<any[]>([])
const error = ref('')
const form = reactive({ name: '', type: 'card', balance: '0' })
const typeNames: Record<string, string> = { cash: 'Наличные', card: 'Карта', deposit: 'Вклад' }

async function load() {
  accounts.value = await api('/accounts')
}
async function create() {
  error.value = ''
  try {
    await api('/accounts', { method: 'POST', body: { ...form } })
    form.name = ''
    form.balance = '0'
    await load()
  } catch (e) {
    error.value = errText(e)
  }
}
onMounted(load)
</script>

<template>
  <h1>Счета</h1>
  <section class="panel">
    <form class="row" @submit.prevent="create">
      <label>Название<input v-model="form.name" required maxlength="25" /></label>
      <label>Тип
        <select v-model="form.type">
          <option v-for="(label, key) in typeNames" :key="key" :value="key">{{ label }}</option>
        </select>
      </label>
      <label>Начальный баланс<input v-model="form.balance" inputmode="decimal" required /></label>
      <button class="btn">Добавить счёт</button>
    </form>
    <p v-if="error" class="err">{{ error }}</p>
  </section>

  <section class="panel" style="margin-top: 16px">
    <table v-if="accounts.length">
      <thead><tr><th>Счёт</th><th>Тип</th><th class="num">Баланс</th></tr></thead>
      <tbody>
        <tr v-for="a in accounts" :key="a.id">
          <td>{{ a.name }}</td><td>{{ typeNames[a.type] }}</td><td class="num">{{ rub(a.balance) }}</td>
        </tr>
      </tbody>
    </table>
    <p v-else class="empty">Счетов пока нет. Добавьте карту или наличные, чтобы записывать операции.</p>
  </section>
</template>
