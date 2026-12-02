<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
const api = useApi()
const messages = ref<any[]>([])
const text = ref('')
const busy = ref(false)
const error = ref('')
const box = ref<HTMLElement>()
const hints = ['На что я трачу больше всего?', 'Как сократить расходы?', 'Сколько я потрачу к концу месяца?']

async function toEnd() {
  await nextTick()
  box.value?.scrollTo({ top: box.value.scrollHeight })
}

async function load() {
  messages.value = await api('/ai/history')
  toEnd()
}

async function send(question?: string) {
  const message = (question ?? text.value).trim()
  if (!message || busy.value) return
  error.value = ''
  busy.value = true
  messages.value.push({ id: 'pending', role: 'user', content: message })
  text.value = ''
  toEnd()
  try {
    const res = await api('/ai/chat', { method: 'POST', body: { message } })
    messages.value.push({ id: crypto.randomUUID(), role: 'assistant', content: res.answer })
  } catch (e) {
    messages.value.pop()
    text.value = message
    error.value = errText(e)
  } finally {
    busy.value = false
    toEnd()
  }
}

async function clear() {
  await api('/ai/history', { method: 'DELETE' })
  messages.value = []
}

onMounted(load)
</script>

<template>
  <h1>Помощник</h1>
  <section class="panel">
    <div ref="box" class="chat">
      <p v-if="!messages.length" class="empty">
        Спросите про свои траты. Помощник знает цифры за текущий месяц и помнит наш разговор.
      </p>
      <div v-for="m in messages" :key="m.id" class="msg" :class="m.role">{{ m.content }}</div>
      <div v-if="busy" class="msg assistant muted">Думаю…</div>
    </div>

    <div v-if="!messages.length" class="row" style="margin-bottom: 12px">
      <button v-for="h in hints" :key="h" class="btn ghost" :disabled="busy" @click="send(h)">{{ h }}</button>
    </div>

    <form class="row" style="flex-wrap: nowrap" @submit.prevent="send()">
      <input v-model="text" style="flex: 1" maxlength="1000" placeholder="Ваш вопрос" :disabled="busy" />
      <button class="btn" :disabled="busy || !text.trim()">Отправить</button>
      <button v-if="messages.length" type="button" class="btn ghost" :disabled="busy" @click="clear">Очистить</button>
    </form>
    <p v-if="error" class="err">{{ error }}</p>
  </section>
</template>

<style scoped>
.chat { display: flex; flex-direction: column; gap: 10px; height: 420px; overflow-y: auto; margin-bottom: 14px; }
.msg { max-width: 78%; padding: 10px 14px; border-radius: 6px; white-space: pre-line; line-height: 1.5; }
.msg.user { align-self: flex-end; background: var(--ink); color: #fff; }
.msg.assistant { align-self: flex-start; background: var(--bg); border: 1px solid var(--line); }
.muted { color: var(--muted); }
</style>
