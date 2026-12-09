<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import HeroTimer from '../components/board/HeroTimer.vue'
import MusicCard from '../components/board/MusicCard.vue'
import TasksCard from '../components/board/TasksCard.vue'
import BoardSkeleton from '../components/board/BoardSkeleton.vue'
import Skeleton from '../components/ds/Skeleton.vue'
import Alert from '../components/ds/Alert.vue'
import MobileMusic from '../components/mobile/MobileMusic.vue'
import MobileTimer from '../components/mobile/MobileTimer.vue'
import { useCommand } from '../composables/useCommand'
import { useIsMobile } from '../composables/useIsMobile'
import { useSpaceKey } from '../composables/useSpaceKey'
import { useAuthStore } from '../stores/auth'
import { useBoardStore } from '../stores/board'
import { useConnectionStore } from '../stores/connection'
import { useTasksStore } from '../stores/tasks'
import { useTimerStore } from '../stores/timer'
import { formatToday, openTasksText } from '../utils/boardText'

const auth = useAuthStore()
const board = useBoardStore()
const connection = useConnectionStore()
const tasks = useTasksStore()
const timer = useTimerStore()
const run = useCommand()
const route = useRoute()
const isMobile = useIsMobile()

const offline = computed(() => connection.status === 'reconnecting')
const today = formatToday(new Date())

// The completed count is shown collapsed, so the list is loaded with the board.
watch(
  () => board.loaded,
  (loaded) => loaded && tasks.done === null && run(tasks.loadDone),
  { immediate: true },
)

useSpaceKey(() => {
  if (board.loaded && !offline.value) void run(timer.toggle)
})
</script>

<template>
  <template v-if="isMobile">
    <!-- Decision u: the desktop offline alert, at the top of the mobile tab. -->
    <Alert v-if="offline" tone="warning" title="Connection lost">
      Reconnecting… The timer keeps running on this device. Changes are disabled until the connection is back.
    </Alert>
    <template v-if="board.loaded">
      <TasksCard v-if="route.name === 'tasks'" mobile />
      <MobileMusic v-else-if="route.name === 'music'" />
      <MobileTimer v-else />
    </template>
    <BoardSkeleton v-else :view="route.name === 'tasks' || route.name === 'music' ? route.name : 'timer'" />
  </template>
  <template v-else>
    <header class="board-header">
      <span class="ds-label-sm app-eyebrow">{{ today }}</span>
      <h1 class="ds-h1">Lock in, {{ auth.firstName }}.</h1>
      <p v-if="board.loaded" class="ds-body app-secondary">{{ openTasksText(tasks.open.length) }}</p>
      <Skeleton v-else :width="320" :height="16" class="board-header__line" />
    </header>
    <Alert v-if="offline" tone="warning" title="Connection lost">
      Reconnecting… The timer keeps running on this device. Changes are disabled until the connection is back.
    </Alert>
    <template v-if="board.loaded">
      <HeroTimer />
      <div class="board-content">
        <TasksCard />
        <MusicCard />
      </div>
    </template>
    <BoardSkeleton v-else view="desktop" />
  </template>
</template>

<style scoped>
.board-header { display: flex; flex-direction: column; gap: var(--space-1); }
/* Centres the stub in the 24 px body line. */
.board-header__line { margin: var(--space-1) 0; }
.board-content { display: flex; align-items: flex-start; gap: var(--space-6); }
</style>
