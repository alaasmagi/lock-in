<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCommand } from '../../composables/useCommand'
import { useLongPressReorder } from '../../composables/useLongPressReorder'
import { useConnectionStore } from '../../stores/connection'
import { useTasksStore } from '../../stores/tasks'
import { useTimerStore } from '../../stores/timer'
import type { TodoDto } from '../../types/api'
import { moveId } from '../../utils/reorder'
import Badge from '../ds/Badge.vue'
import Icon from '../ds/Icon.vue'
import Input from '../ds/Input.vue'
import TodoRow from '../lockin/TodoRow.vue'

// mobile: Mobile 03 Tasks page (page header, compact rows, long-press reorder) instead of the Desktop board card.
const props = defineProps<{ mobile?: boolean }>()

const tasks = useTasksStore()
const timer = useTimerStore()
const connection = useConnectionStore()
const run = useCommand()

const offline = computed(() => connection.status === 'reconnecting')
const newTitle = ref('')
const showCompleted = ref(false)
const draggedId = ref<string | null>(null)
const list = ref<HTMLElement | null>(null)

function add(): void {
  const title = newTitle.value
  newTitle.value = ''
  void run(() => tasks.add(title))
}

function toggle(todo: TodoDto): void {
  void run(() => (todo.isDone ? tasks.reopen(todo.id) : tasks.complete(todo.id)))
}

function reorder(movedId: string, targetId: string): void {
  const ids = tasks.open.map((todo) => todo.id)
  const next = moveId(ids, movedId, targetId)
  if (next !== ids) void run(() => tasks.reorder(next))
}

function drop(targetId: string): void {
  if (draggedId.value) reorder(draggedId.value, targetId)
  draggedId.value = null
}

const longPress = useLongPressReorder(list, reorder)

function onTouchStart(event: TouchEvent, id: string): void {
  if (props.mobile && !offline.value) longPress.onTouchStart(event, id)
}
</script>

<template>
  <section :class="mobile ? 'tasks tasks--page' : 'app-card tasks'">
    <header class="tasks__header">
      <h1 v-if="mobile" class="ds-h1">Tasks</h1>
      <h2 v-else class="ds-h3">Tasks</h2>
      <Badge>{{ tasks.open.length }} open</Badge>
    </header>
    <Input
      v-model="newTitle"
      label="New task"
      :placeholder="mobile ? 'Add a task' : 'What will you lock in on next? Press Enter to add'"
      maxlength="200"
      enterkeyhint="done"
      :disabled="offline"
      @keydown.enter.prevent="add"
    />
    <ul
      v-if="tasks.open.length"
      ref="list"
      class="tasks__list"
      @touchmove="longPress.onTouchMove"
      @touchend="longPress.onTouchEnd"
      @touchcancel="longPress.onTouchEnd"
    >
      <li
        v-for="todo in tasks.open"
        :key="todo.id"
        :data-reorder-id="todo.id"
        :class="{ 'tasks__item--lifted': longPress.draggingId.value === todo.id }"
        :draggable="!mobile && !offline"
        @dragstart="draggedId = todo.id"
        @dragend="draggedId = null"
        @dragover.prevent
        @drop.prevent="drop(todo.id)"
        @touchstart.passive="onTouchStart($event, todo.id)"
      >
        <TodoRow
          :todo="todo"
          :active="todo.id === timer.timer?.activeTodoId"
          :disabled="offline"
          :compact="mobile"
          @toggle="toggle(todo)"
          @set-active="run(() => timer.setActiveTodo(todo.id))"
          @remove="run(() => tasks.remove(todo.id))"
          @rename="(title) => run(() => tasks.rename(todo.id, title))"
        />
      </li>
    </ul>
    <div v-else class="tasks__empty">
      <span class="tasks__empty-icon"><Icon name="list-todo" :size="30" /></span>
      <h3 class="ds-h3">Nothing to lock in on yet</h3>
      <p class="ds-body app-secondary">Add your first task above. The top open task shows up on the TV while you focus.</p>
    </div>
    <template v-if="tasks.done?.length">
      <button type="button" class="tasks__completed" :aria-expanded="showCompleted" @click="showCompleted = !showCompleted">
        <Icon :name="showCompleted ? 'chevron-down' : 'chevron-right'" :size="20" />
        Completed ({{ tasks.done.length }})
      </button>
      <ul v-if="showCompleted" class="tasks__list">
        <li v-for="todo in tasks.done" :key="todo.id">
          <TodoRow
            :todo="todo"
            :disabled="offline"
            :compact="mobile"
            @toggle="toggle(todo)"
            @remove="run(() => tasks.remove(todo.id))"
          />
        </li>
      </ul>
    </template>
    <p v-if="mobile && tasks.open.length" class="ds-caption app-secondary">
      Long-press a task to reorder. Tap the target to make it active.
    </p>
  </section>
</template>

<style scoped>
.tasks { flex: 1; min-width: 0; }
.tasks--page { display: flex; flex-direction: column; gap: var(--space-4); }
.tasks__header { display: flex; align-items: center; gap: var(--space-3); }
.tasks--page .tasks__header { gap: var(--space-2); }
.tasks__list { display: flex; flex-direction: column; gap: var(--space-2); margin: 0; padding: 0; list-style: none; }
.tasks__item--lifted { opacity: 0.6; }
.tasks__empty { display: flex; flex-direction: column; align-items: center; gap: var(--space-3); padding: var(--space-10) 0; text-align: center; }
.tasks__empty p { max-width: 420px; }
.tasks__empty-icon { display: inline-flex; align-items: center; justify-content: center; width: 64px; height: 64px; border-radius: var(--radius-xl); background: var(--color-accent-subtle); color: var(--color-accent-text); }
.tasks__completed { display: inline-flex; align-self: flex-start; align-items: center; gap: var(--space-2); padding: 0; border: 0; background: transparent; color: var(--color-text-secondary); font: inherit; font-size: 14px; line-height: 20px; font-weight: 600; cursor: pointer; }
.tasks__completed:focus-visible { outline: var(--border-thick) solid var(--color-focus-ring); outline-offset: 2px; border-radius: var(--radius-xs); }
</style>
