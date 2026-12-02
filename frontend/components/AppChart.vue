<script setup lang="ts">
import { Chart, registerables } from 'chart.js'
Chart.register(...registerables)

const props = defineProps<{ type: 'doughnut' | 'bar'; labels: string[]; datasets: any[] }>()
const el = ref<HTMLCanvasElement>()
let chart: Chart | null = null

function draw() {
  chart?.destroy()
  if (!el.value) return
  chart = new Chart(el.value, {
    type: props.type,
    data: { labels: props.labels, datasets: props.datasets },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
  })
}
onMounted(draw)
watch(() => [props.labels, props.datasets], draw, { deep: true })
onBeforeUnmount(() => chart?.destroy())
</script>

<template>
  <div class="chart"><canvas ref="el" /></div>
</template>
