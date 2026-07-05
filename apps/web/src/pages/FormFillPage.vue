<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getSchema, submit } from '../api/forms';
import { ApiError } from '../api/http';
import DynamicForm from '../components/form/DynamicForm.vue';
import type { FieldError, TrimmedSchema } from '../types/schema';

const route = useRoute();
const router = useRouter();
// setup 期取一次即可：App.vue 给 router-view 加了 :key，换 key 会重挂载本组件
const formKey = String(route.params.key);

const schema = ref<TrimmedSchema | null>(null);
const pageError = ref('');
const fieldErrors = ref<FieldError[]>([]);
const submitting = ref(false);

onMounted(async () => {
  try {
    schema.value = await getSchema(formKey);
  } catch (error) {
    pageError.value =
      error instanceof ApiError ? `${error.body.message}（${error.body.code}）` : '加载表单失败';
  }
});

async function onSubmit(formData: Record<string, unknown>) {
  submitting.value = true;
  fieldErrors.value = [];
  pageError.value = '';
  try {
    await submit(formKey, formData);
    await router.push('/my');
  } catch (error) {
    if (error instanceof ApiError && error.body.statusCode === 422) {
      fieldErrors.value = (error.body.details as FieldError[]) ?? [];
      pageError.value = '表单有错误，请检查标红的字段';
    } else if (error instanceof ApiError) {
      pageError.value = `${error.body.message}（requestId: ${error.body.requestId ?? '-'}）`;
    } else {
      pageError.value = '提交失败，请稍后再试';
    }
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="fill">
    <header class="fill-head">
      <router-link to="/forms" class="back">← 返回表单中心</router-link>
      <h1>{{ schema?.title ?? '表单填写' }}</h1>
      <p v-if="schema" class="fill-meta mono muted">
        v{{ schema.version }} · {{ schema.fields.length }} 个字段
      </p>
    </header>

    <p v-if="pageError" class="error page-error">{{ pageError }}</p>

    <main class="page fill-card">
      <DynamicForm
        v-if="schema"
        :schema="schema"
        :form-key="formKey"
        :errors="fieldErrors"
        :submitting="submitting"
        @submit="onSubmit"
      />
      <p v-else-if="!pageError" class="muted">加载中…</p>
    </main>
  </div>
</template>

<style scoped>
.fill {
  max-width: 640px;
  margin: 0 auto;
}

.fill-head {
  margin-bottom: 18px;
}

.back {
  font-size: 13px;
  display: inline-block;
  margin-bottom: 14px;
}

.fill-meta {
  font-size: 12px;
  margin: 0;
}

.page-error {
  padding: 10px 14px;
  border: 1px solid var(--seal);
  border-radius: var(--radius-sm);
  background: rgba(192, 58, 43, 0.05);
  font-size: 14px;
}

.fill-card {
  padding: 28px 32px 32px;
}
</style>
