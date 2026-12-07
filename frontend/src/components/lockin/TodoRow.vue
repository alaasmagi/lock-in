<script setup lang="ts">
import { nextTick, ref } from 'vue'
import type { TodoDto } from '../../types/api'
import Badge from '../ds/Badge.vue'
import Checkbox from '../ds/Checkbox.vue'
import Icon from '../ds/Icon.vue'
import IconButton from '../ds/IconButton.vue'

// compact: Mobile 03 rows without the grip and the pomodoro estimate.
const props = defineProps<{ todo: TodoDto; active?: boolean; disabled?: boolean; compact?: boolean }>()
const emit = defineEmits<{
  toggle: []
  setActive: []
  remove: []
  rename: [title: string]
}>()

const editing = ref(false)
const draft = ref('')
const input = ref<HTMLInputElement | null>(null)

// Decision n in docs/web-client-decisions.md: clicking the title starts the inline edit.
async function startEdit(): Promise<void> {
  if (props.todo.isDone || props.disabled) return
  draft.value = props.todo.title
  editing.value = true
  await nextTick()
  input.value?.focus()
}

function save(): void {
  editing.value = false
  emit('rename', draft.value)
}
</script>

<template>
  <div
    :class="[
      'todo-row',
      { 'todo-row--active': active, 'todo-row--done': todo.isDone, 'todo-row--editing': editing, 'todo-row--compact': compact },
    ]"
  >
    <span v-if="!compact" class="todo-row__grip" aria-hidden="true"><Icon name="grip-vertical" :size="20" /></span>
    <template v-if="editing">
      <div class="ds-field__control todo-row__edit">
        <input
          ref="input"
          v-model="draft"
          class="ds-field__input"
          aria-label="Task title"
          maxlength="200"
          @keydown.enter.prevent="save"
          @keydown.esc.prevent="editing = false"
          @blur="editing = false"
        />
      </div>
      <span class="todo-row__hint">Enter to save · Esc to cancel</span>
    </template>
    <template v-else>
      <Checkbox :model-value="todo.isDone" :disabled="disabled" @update:model-value="emit('toggle')">
        <span class="ds-visually-hidden">{{ todo.isDone ? `Reopen ${todo.title}` : `Complete ${todo.title}` }}</span>
      </Checkbox>
      <button type="button" class="todo-row__title" :disabled="todo.isDone || disabled" @click="startEdit">
        {{ todo.title }}
      </button>
      <span v-if="todo.estimatedPomodoros && !compact" class="todo-row__pomodoros" :title="`${todo.estimatedPomodoros} pomodoros estimated`">
        <Icon name="timer" :size="16" />{{ todo.estimatedPomodoros }}
      </span>
      <Badge v-if="active" tone="accent">Active</Badge>
      <IconButton
        v-else-if="!todo.isDone"
        icon="target"
        label="Set as active task"
        :disabled="disabled"
        @click="emit('setActive')"
      />
      <IconButton icon="trash" label="Delete task" :disabled="disabled" @click="emit('remove')" />
    </template>
  </div>
</template>

<style scoped>
.todo-row { display: flex; align-items: center; gap: var(--space-3); height: 56px; padding: var(--space-2) var(--space-4); background: var(--color-bg-surface); border: var(--border-thin) solid var(--color-border-default); border-radius: var(--radius-md); }
.todo-row--compact { gap: var(--space-2); padding: var(--space-2) var(--space-3); }
.todo-row--active { background: var(--color-accent-subtle); border-color: var(--color-accent-border); }
.todo-row--editing { border-color: var(--color-accent-border); }
.todo-row__grip { display: inline-flex; color: var(--color-text-secondary); cursor: grab; }
.todo-row--done .todo-row__grip, .todo-row--editing .todo-row__grip { cursor: default; }
.todo-row__title { flex: 1; min-width: 0; padding: 0; border: 0; background: transparent; color: var(--color-text-primary); font: inherit; font-size: 16px; line-height: 24px; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: text; }
.todo-row__title:disabled { cursor: default; }
.todo-row--done .todo-row__title { color: var(--color-text-muted); text-decoration: line-through; }
.todo-row__title:focus-visible { outline: var(--border-thick) solid var(--color-focus-ring); outline-offset: 2px; border-radius: var(--radius-xs); }
.todo-row__pomodoros { display: inline-flex; align-items: center; gap: var(--space-1); color: var(--color-text-secondary); font-size: 12px; line-height: 16px; }
.todo-row__edit { flex: 1; min-width: 0; }
.todo-row__hint { color: var(--color-text-secondary); font-size: 12px; line-height: 16px; white-space: nowrap; }
</style>
