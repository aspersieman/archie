import { parsePbDate, formatElapsed, minutesBetween } from '~/utils/billing'
import type { WorkItemRecord } from '@@/types/billing'

// Shared by the work log page and the header: elapsed time + stop flow.
// Stopping records the end time, then asks for details via TimerCompleteModal.
export const useRunningTimer = () => {
  const { runningItem, saveWorkItem } = useBilling()
  const completingItem = useState<WorkItemRecord | null>('timer-completing-item', () => null)
  const now = useState('timer-now', () => Date.now())

  onMounted(() => {
    const tick = setInterval(() => (now.value = Date.now()), 1000)
    onBeforeUnmount(() => clearInterval(tick))
  })

  const elapsed = computed(() => {
    const start = parsePbDate(runningItem.value?.start)
    return start ? formatElapsed(Math.max(0, now.value - start.getTime())) : '00:00:00'
  })

  const stopTimer = async () => {
    const item = runningItem.value
    if (!item) return
    const end = new Date()
    const start = parsePbDate(item.start) as Date
    completingItem.value = await saveWorkItem(
      { end: end.toISOString().replace('T', ' '), duration: minutesBetween(start, end) },
      item.id
    )
  }

  return { runningItem, completingItem, elapsed, stopTimer }
}
