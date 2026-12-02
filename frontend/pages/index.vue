<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
const api = useApi()
const today = new Date().toISOString().slice(0, 10)
const from = ref(today.slice(0, 8) + '01')
const to = ref(today)
const summary = ref<any>(null)
const cats = ref<any>(null)
const daily = ref<any>(null)
const recent = ref<any[]>([])
const error = ref('')

async function load() {
  error.value = ''
  const query = { from: from.value, to: to.value }
  try {
    ;[summary.value, cats.value, daily.value] = await Promise.all([
      api('/stats/summary', { query }),
      api('/stats/by-category', { query }),
      api('/stats/daily', { query }),
    ])
    recent.value = (await api('/transactions', { query: { limit: 8 } })).items
  } catch (e) {
    error.value = errText(e)
  }
}
onMounted(load)
watch([from, to], load)

const palette = ['#14213d', '#1f7a5c', '#b4233b', '#6b7fa3', '#c9a227', '#7a4e9c', '#2f9aa8', '#8a8f98']
const pie = computed(() => ({
  labels: (cats.value?.items ?? []).map((i: any) => i.name),
  datasets: [{ data: (cats.value?.items ?? []).map((i: any) => Number(i.total)), backgroundColor: palette }],
}))
const bars = computed(() => ({
  labels: (daily.value?.items ?? []).map((i: any) => shortDate(i.date)),
  datasets: [
    { label: 'Доходы', data: (daily.value?.items ?? []).map((i: any) => Number(i.income)), backgroundColor: '#1f7a5c' },
    { label: 'Расходы', data: (daily.value?.items ?? []).map((i: any) => Number(i.expense)), backgroundColor: '#b4233b' },
  ],
}))
</script>

<template>
  <h1>Обзор</h1>
  <div class="row" style="margin-bottom: 16px">
    <label>С<input v-model="from" type="date" /></label>
    <label>По<input v-model="to" type="date" /></label>
  </div>
  <p v-if="error" class="err">{{ error }}</p>

  <div v-if="summary" class="strip">
    <div><span>Доходы</span><strong class="in">{{ rub(summary.income) }}</strong></div>
    <div><span>Расходы</span><strong class="out">{{ rub(summary.expense) }}</strong></div>
    <div><span>Итог периода</span><strong>{{ rub(summary.net) }}</strong></div>
    <div><span>Всего на счетах</span><strong>{{ rub(summary.totalBalance) }}</strong></div>
  </div>

  <div class="grid">
    <section class="panel">
      <h2>Расходы по категориям</h2>
      <AppChart v-if="pie.labels.length" type="doughnut" :labels="pie.labels" :datasets="pie.datasets" />
      <p v-else class="empty">За этот период расходов нет.</p>
    </section>
    <section class="panel">
      <h2>Доходы и расходы по дням</h2>
      <AppChart v-if="bars.labels.length" type="bar" :labels="bars.labels" :datasets="bars.datasets" />
      <p v-else class="empty">За этот период операций нет.</p>
    </section>
  </div>

  <AiDigest :from="from" :to="to" />

  <section class="panel" style="margin-top: 16px">
    <h2>Последние операции</h2>
    <table v-if="recent.length">
      <tbody>
        <tr v-for="t in recent" :key="t.id">
          <td>{{ shortDate(t.date) }}</td>
          <td>{{ t.type === 'transfer' ? `${t.account.name} → ${t.transferAccount?.name}` : t.category?.name }}</td>
          <td>{{ t.comment }}</td>
          <td class="num" :class="t.type === 'income' ? 'in' : t.type === 'expense' ? 'out' : ''">
            {{ t.type === 'income' ? '+' : t.type === 'expense' ? '−' : '' }}{{ rub(t.amount) }}
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else class="empty">Операций пока нет. Добавьте первую на вкладке «Операции».</p>
  </section>
</template>
