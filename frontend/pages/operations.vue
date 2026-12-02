<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
const api = useApi()
const LIMIT = 15
const accounts = ref<any[]>([])
const categories = ref<any[]>([])
const list = ref<any>({ items: [], total: 0 })
const offset = ref(0)
const filterType = ref('')
const error = ref('')
const saved = ref('')
const form = reactive({
  type: 'expense', amount: '', accountId: '', transferAccountId: '', categoryId: '',
  date: new Date().toISOString().slice(0, 10), comment: '',
})
const types = [['expense', 'Расход'], ['income', 'Доход'], ['transfer', 'Перевод']]

const filteredCategories = computed(() =>
  categories.value.filter((c) => !c.type || c.type === form.type),
)

async function loadList() {
  list.value = await api('/transactions', {
    query: { limit: LIMIT, offset: offset.value, ...(filterType.value && { type: filterType.value }) },
  })
}
async function submit() {
  error.value = ''
  saved.value = ''
  const body: Record<string, string> = {
    type: form.type, amount: form.amount, accountId: form.accountId, date: form.date,
  }
  if (form.type === 'transfer') body.transferAccountId = form.transferAccountId
  else body.categoryId = form.categoryId
  if (form.comment.trim()) body.comment = form.comment.trim()
  try {
    await api('/transactions', { method: 'POST', body })
    saved.value = 'Операция добавлена'
    form.amount = ''
    form.comment = ''
    offset.value = 0
    await loadList()
  } catch (e) {
    error.value = errText(e)
  }
}
watch(() => form.type, () => (form.categoryId = ''))
watch(filterType, () => { offset.value = 0; loadList() })
onMounted(async () => {
  ;[accounts.value, categories.value] = await Promise.all([api('/accounts'), api('/categories')])
  await loadList()
})
</script>

<template>
  <h1>Операции</h1>
  <section class="panel">
    <form class="row" @submit.prevent="submit">
      <div class="seg" role="group" aria-label="Тип операции">
        <button v-for="[value, label] in types" :key="value" type="button" :class="{ on: form.type === value }" @click="form.type = value">{{ label }}</button>
      </div>
      <label>Сумма<input v-model="form.amount" inputmode="decimal" placeholder="1500.50" required /></label>
      <label>{{ form.type === 'transfer' ? 'Со счёта' : 'Счёт' }}
        <select v-model="form.accountId" required>
          <option value="" disabled>Выберите</option>
          <option v-for="a in accounts" :key="a.id" :value="a.id">{{ a.name }}</option>
        </select>
      </label>
      <label v-if="form.type === 'transfer'">На счёт
        <select v-model="form.transferAccountId" required>
          <option value="" disabled>Выберите</option>
          <option v-for="a in accounts" :key="a.id" :value="a.id">{{ a.name }}</option>
        </select>
      </label>
      <label v-else>Категория
        <select v-model="form.categoryId" required>
          <option value="" disabled>Выберите</option>
          <option v-for="c in filteredCategories" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
      </label>
      <label>Дата<input v-model="form.date" type="date" required /></label>
      <label>Комментарий<input v-model="form.comment" maxlength="60" /></label>
      <button class="btn">Добавить операцию</button>
    </form>
    <p v-if="error" class="err">{{ error }}</p>
    <p v-if="saved" class="in">{{ saved }}</p>
    <p v-if="!accounts.length" class="empty">Сначала добавьте счёт на вкладке «Счета».</p>
  </section>

  <section class="panel" style="margin-top: 16px">
    <div class="row" style="margin-bottom: 8px">
      <label>Показать
        <select v-model="filterType">
          <option value="">Все операции</option>
          <option v-for="[value, label] in types" :key="value" :value="value">{{ label }}</option>
        </select>
      </label>
    </div>
    <table v-if="list.items.length">
      <thead><tr><th>Дата</th><th>Счёт</th><th>Категория</th><th>Комментарий</th><th class="num">Сумма</th></tr></thead>
      <tbody>
        <tr v-for="t in list.items" :key="t.id">
          <td>{{ shortDate(t.date) }}</td>
          <td>{{ t.type === 'transfer' ? `${t.account.name} → ${t.transferAccount?.name}` : t.account.name }}</td>
          <td>{{ t.category?.name ?? 'Перевод' }}</td>
          <td>{{ t.comment }}</td>
          <td class="num" :class="t.type === 'income' ? 'in' : t.type === 'expense' ? 'out' : ''">
            {{ t.type === 'income' ? '+' : t.type === 'expense' ? '−' : '' }}{{ rub(t.amount) }}
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else class="empty">Операций пока нет.</p>
    <div class="row" style="margin-top: 12px; align-items: center">
      <button class="btn ghost" :disabled="offset === 0" @click="offset -= LIMIT; loadList()">Назад</button>
      <button class="btn ghost" :disabled="offset + LIMIT >= list.total" @click="offset += LIMIT; loadList()">Далее</button>
      <span class="empty" style="padding: 0">Всего: {{ list.total }}</span>
    </div>
  </section>
</template>
