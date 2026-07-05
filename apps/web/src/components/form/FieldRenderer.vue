<script setup lang="ts">
// 单字段渲染器：field.type → 具体控件的映射。
// defineModel + 各控件原生 v-model：数字用 v-model.number，checkbox 天然是 boolean。
import type { FieldError, SchemaField } from '../../types/schema';

const { field, required, error } = defineProps<{
  field: SchemaField;
  required?: boolean;
  error?: FieldError;
}>();

const model = defineModel<any>();
</script>

<template>
  <label class="field" :class="{ 'field-checkbox': field.type === 'checkbox' }">
    <span class="field-label">
      {{ field.label }}
      <span v-if="required" class="error">*</span>
    </span>

    <select v-if="field.type === 'select'" v-model="model">
      <option value="" disabled>请选择</option>
      <option v-for="option in field.options" :key="option.value" :value="option.value">
        {{ option.label }}
      </option>
    </select>

    <input v-else-if="field.type === 'checkbox'" v-model="model" type="checkbox" class="checkbox" />

    <textarea
      v-else-if="field.type === 'textarea'"
      v-model="model"
      :placeholder="field.placeholder"
      rows="3"
    ></textarea>

    <input
      v-else-if="field.type === 'number'"
      v-model.number="model"
      type="number"
      :disabled="field.readonly"
      :placeholder="field.placeholder"
    />

    <input v-else v-model="model" type="text" :placeholder="field.placeholder" />

    <span v-if="error" class="error field-error">{{ error.message }}</span>
  </label>
</template>

<style scoped>
.field-label {
  font-size: 14px;
  color: var(--ink-soft);
}
.field-checkbox {
  display: flex;
  align-items: center;
  gap: 8px;
}
.field-checkbox .checkbox {
  width: auto;
  margin: 0;
  order: -1;
}
.field-error {
  display: block;
  font-size: 13px;
  margin-top: 4px;
}
input:disabled {
  background: var(--paper);
  color: var(--stone);
}
</style>
