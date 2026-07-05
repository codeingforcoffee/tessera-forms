<script setup lang="ts">
// schema 驱动的动态表单 —— 前端与 BFF 联动引擎的接线处。
//
// 分工：联动规则住在 BFF（无状态计算），前端只做两件事——
// 1. trigger 字段变更 → debounce 调 /calculate（用 watch 只盯 BFF 声明过的字段）；
// 2. 把返回的 patches 应用到本地渲染状态（hidden/required/value）。
// 规则改了不用发前端版本，这就是把逻辑上收到 BFF 的收益。
import { computed, reactive, watch } from 'vue';
import { calculate } from '../../api/forms';
import type { FieldError, LinkagePatch, TrimmedSchema } from '../../types/schema';
import FieldRenderer from './FieldRenderer.vue';

const {
  schema,
  formKey,
  errors = [],
  submitting = false,
} = defineProps<{
  schema: TrimmedSchema;
  formKey: string;
  errors?: FieldError[];
  submitting?: boolean;
}>();

const emit = defineEmits<{
  submit: [formData: Record<string, unknown>];
}>();

const formData = reactive<Record<string, unknown>>({});
const fieldState = reactive<Record<string, { hidden: boolean; required: boolean }>>({});

watch(
  () => schema,
  (next) => {
    for (const field of next.fields) {
      fieldState[field.id] = {
        hidden: field.hidden ?? false,
        required: field.required ?? false,
      };
      if (!(field.id in formData)) {
        formData[field.id] = field.type === 'checkbox' ? false : null;
      }
    }
  },
  { immediate: true },
);

// 只盯 trigger 字段：getter 里只读这些字段，其他字段变更不会触发网络往返
watch(
  () => schema.triggerFields.map((fieldId) => formData[fieldId]),
  () => scheduleCalculate(),
);

let debounceTimer: ReturnType<typeof setTimeout> | undefined;

function scheduleCalculate() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => void runCalculate(), 300);
}

async function runCalculate() {
  try {
    const { patches } = await calculate(formKey, { ...formData });
    applyPatches(patches);
  } catch {
    // 联动失败不阻塞填写——前端对 BFF 降级语义的配合：没有联动也能继续填
  }
}

function applyPatches(patches: LinkagePatch[]) {
  for (const patch of patches) {
    const state = fieldState[patch.field];
    if (!state) {
      continue; // patch 指向的字段可能已被角色裁剪掉，直接忽略
    }
    switch (patch.action) {
      case 'show':
        state.hidden = false;
        break;
      case 'hide':
        state.hidden = true;
        formData[patch.field] = null; // 隐藏同时清值：脏值不跟着提交
        break;
      case 'setRequired':
        state.required = patch.required ?? true;
        break;
      case 'setValue':
        formData[patch.field] = patch.value;
        break;
    }
  }
}

const errorByField = computed(() => new Map(errors.map((error) => [error.fieldId, error])));
</script>

<template>
  <form @submit.prevent="emit('submit', { ...formData })">
    <template v-for="field in schema.fields" :key="field.id">
      <FieldRenderer
        v-if="!fieldState[field.id]?.hidden"
        v-model="formData[field.id]"
        :field="field"
        :required="fieldState[field.id]?.required"
        :error="errorByField.get(field.id)"
      />
    </template>
    <button type="submit" :disabled="submitting">
      {{ submitting ? '提交中…' : '提交申请' }}
    </button>
  </form>
</template>
