<script setup lang="ts">
const props = defineProps<{ from: string; to: string }>()
const api = useApi()
const text = ref('')
const error = ref('')
const loading = ref(false)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await api('/ai/digest', { query: { from: props.from, to: props.to } })
    text.value = res.digest
  } catch (e) {
    error.value = errText(e)
  } finally {
    loading.value = false
  }
}

watch(() => [props.from, props.to], () => (text.value = ''))
</script>

<template>
  <section class="panel" style="margin-top: 16px">
    <div class="row" style="justify-content: space-between; align-items: center">
      <h2 style="margin: 0">Разбор от AI</h2>
      <button class="btn" :disabled="loading" @click="load">
        {{ loading ? 'Анализирую…' : text ? 'Обновить' : 'Получить разбор' }}
      </button>
    </div>
    <p v-if="error" class="err">{{ error }}</p>
    <p v-if="text" class="digest">{{ text }}</p>
    <p v-else-if="!loading && !error" class="empty">
      Нажмите кнопку, и AI разберёт ваши траты за выбранный период и даст советы.
    </p>
  </section>
</template>

<style scoped>
.digest { white-space: pre-line; line-height: 1.6; margin: 14px 0 0; max-width: 70ch; }
</style>
