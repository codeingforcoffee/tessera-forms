<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { mySubmissions } from '../api/forms';
import { ApiError } from '../api/http';
import { STATUS_LABELS, STATUS_STAMP } from '../constants/status';
import type { SubmissionsResponse } from '../types/schema';

const data = ref<SubmissionsResponse | null>(null);
const pageError = ref('');

onMounted(async () => {
  try {
    data.value = await mySubmissions();
  } catch (error) {
    pageError.value =
      error instanceof ApiError ? `${error.body.message}（${error.body.code}）` : '加载失败';
  }
});

function formatAmount(amount: number | null): string {
  return amount === null ? '—' : `¥${amount.toLocaleString('zh-CN')}`;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString('zh-CN');
}
</script>

<template>
  <div>
    <header class="head">
      <h1>我的申请</h1>
      <p class="muted">提交过的申请和它们的审批进度。</p>
    </header>

    <p v-if="pageError" class="error">{{ pageError }}</p>

    <p v-if="data && data.degraded.length > 0" class="banner-degraded">
      部分信息暂不可用（{{ data.degraded.join('、') }}），对应列以「—」显示——列表主体不受影响
    </p>

    <div v-if="data && data.items.length === 0" class="page empty">
      <p class="muted">还没有提交过申请。</p>
      <router-link to="/forms">去表单中心选一个业务 →</router-link>
    </div>

    <div v-if="data && data.items.length > 0" class="page">
      <table class="data-table">
        <thead>
          <tr>
            <th>表单</th>
            <th class="num">金额</th>
            <th>状态</th>
            <th>提交人</th>
            <th>审批人</th>
            <th>提交时间</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in data.items" :key="item.id">
            <td>{{ item.templateTitle ?? item.templateKey }}</td>
            <td class="num">{{ formatAmount(item.amount) }}</td>
            <td>
              <span class="stamp" :class="STATUS_STAMP[item.status] ?? 'stamp-amber'">
                {{ STATUS_LABELS[item.status] ?? item.status }}
              </span>
            </td>
            <td>{{ item.submitterName ?? '—' }}</td>
            <td>{{ item.approverName ?? '—' }}</td>
            <td class="mono time">{{ formatTime(item.submittedAt) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <p v-if="!data && !pageError" class="muted">加载中…</p>
  </div>
</template>

<style scoped>
.head {
  margin-bottom: 20px;
}

.empty {
  text-align: center;
  padding: 48px 28px;
}

.time {
  font-size: 13px;
  color: var(--ink-soft);
}
</style>
