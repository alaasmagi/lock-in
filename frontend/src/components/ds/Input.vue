<script setup lang="ts">
import { computed, useAttrs, useId } from 'vue'
import Icon, { type IconName } from './Icon.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    label?: string
    helper?: string
    error?: string
    icon?: IconName
    id?: string
    disabled?: boolean
    readonly?: boolean
    placeholder?: string
  }>(),
  { placeholder: ' ' },
)
const model = defineModel<string | number>()

const attrs = useAttrs()
const autoId = useId()
const fieldId = computed(() => props.id ?? autoId)
const message = computed(() => props.error || props.helper)
const inputAttrs = computed(() => {
  const { class: _, ...rest } = attrs
  return rest
})
</script>

<template>
  <div
    :class="[
      'ds-field',
      { 'ds-field--error': error, 'ds-field--disabled': disabled, 'ds-field--readonly': readonly },
      attrs.class,
    ]"
  >
    <label v-if="label" class="ds-field__label" :for="fieldId">{{ label }}</label>
    <div class="ds-field__control">
      <Icon v-if="icon" :name="icon" :size="20" class="ds-field__icon" />
      <input
        :id="fieldId"
        v-model="model"
        class="ds-field__input"
        :disabled="disabled"
        :readonly="readonly"
        :placeholder="placeholder"
        :aria-invalid="!!error || undefined"
        :aria-describedby="message ? `${fieldId}-msg` : undefined"
        v-bind="inputAttrs"
      />
    </div>
    <span v-if="message" :id="`${fieldId}-msg`" class="ds-field__helper" :role="error ? 'alert' : undefined">
      {{ message }}
    </span>
  </div>
</template>
