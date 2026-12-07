<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCommand } from '../../composables/useCommand'
import { useConnectionStore } from '../../stores/connection'
import { useTasksStore } from '../../stores/tasks'
import { useTimerStore } from '../../stores/timer'
import type { TodoDto } from '../../types/api'
import Badge from '../ds/Badge.vue'
import Icon from '../ds/Icon.vue'
import Input from '../ds/Input.vue'
import TodoRow from '../lockin/TodoRow.vue'

const tasks = useTasksStore()
const timer = useTimerStore()
const connection = useConnectionStore()
const run = useCommand()

const offline = computed(() => connection.status === 'reconnecting')
const newTitle = ref('')
const showCompleted = ref(false)
const draggedId = ref<string | null>(null)

function add(): void {
  const title = newTitle.value
  newTitle.value = ''
  void run(() => tasks.add(title))
}

function toggle(todo: TodoDto): void {
  void run(() => (todo.isDone ? tasks.reopen(todo.id) : tasks.complete(todo.id)))
}

function drop(targetId: string): void {
  const moved = draggedId.value
  draggedId.value = null
  if (!moved || moved === targetId) return
  const ids = tasks.open.map((todo) => todo.id).filter((id) => id !== moved)
  ids.splice(ids.indexOf(targetId) + (indexOf(moved) < indexOf(targetId) ? 1 : 0), 0, moved)
  void run(() => tasks.reorder(ids))
}

function indexOf(id: string): number {
  return tasks.open.findIndex((todo) => todo.id === id)
}
</script>

<template>
  <section class="app-card tasks">
    <header class="tasks__header">
      <h2 class="ds-h3">Tasks</h2>
      <Badge>{{ tasks.open.length }} open</Badge>
    </header>
    <Input
      v-model="newTitle"
      label="New task"
      placeholder="What will you lock in on next? Press Enter to add"
      maxlength="200"
      :disabled="offline"
      @keydown.enter.prevent="add"
    />
    <ul v-if="tasks.open.length" class="tasks__list">
      <li
        v-for="todo in tasks.open"
        :key="todo.id"
        :draggable="!offline"
        @dragstart="draggedId = todo.id"
        @dragend="draggedId = null"
        @dragover.prevent
        @drop.prevent="drop(todo.id)"
      >
        <TodoRow
          :todo="todo"
          :active="todo.id === timer.timer?.activeTodoId"
          :disabled="offline"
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
          <TodoRow :todo="todo" :disabled="offline" @toggle="toggle(todo)" @remove="run(() => tasks.remove(todo.id))" />
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.tasks { flex: 1; min-width: 0; }
.tasks__header { display: flex; align-items: center; gap: var(--space-3); }
.tasks__list { display: flex; flex-direction: column; gap: var(--space-2); margin: 0; padding: 0; list-style: none; }
.tasks__empty { display: flex; flex-direction: column; align-items: center; gap: var(--space-3); padding: var(--space-10) 0; text-align: center; }
.tasks__empty p { max-width: 420px; }
.tasks__empty-icon { display: inline-flex; align-items: center; justify-content: center; width: 64px; height: 64px; border-radius: var(--radius-xl); background: var(--color-accent-subtle); color: var(--color-accent-text); }
.tasks__completed { display: inline-flex; align-self: flex-start; align-items: center; gap: var(--space-2); padding: 0; border: 0; background: transparent; color: var(--color-text-secondary); font: inherit; font-size: 14px; line-height: 20px; font-weight: 600; cursor: pointer; }
.tasks__completed:focus-visible { outline: var(--border-thick) solid var(--color-focus-ring); outline-offset: 2px; border-radius: var(--radius-xs); }
</style>
