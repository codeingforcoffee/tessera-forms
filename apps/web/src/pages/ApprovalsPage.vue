<script setup lang="ts">
// 待我审批（仅 finance）：数据来自 GET /api/approvals。
// 员工到不了这里——路由守卫先拦一道（UX），BFF 的 RolesGuard 再拦一道（真正的墙）。
import { onMounted, ref } from 'vue';
import { decideApproval, myApprovals } from '../api/forms';
import { ApiError } from '../api/http';
import { STATUS_LABELS } from '../constants/status';
import type { ApprovalItem } from '../types/schema';

const items = ref<ApprovalItem[]>([]);
const degraded = ref<string[]>([]);
const loading = ref(true);
const pageError = ref('');
const notice = ref('');
const decidingId = ref('');
const comments = ref<Record<string, string>>({});

async function load() {
  loading.value = true;
  pageError.value = '';
  try {
    const data = await myApprovals();
    items.value = data.items;
    degraded.value = data.degraded;
  } catch (error) {
    pageError.value =
      error instanceof ApiError ? `${error.body.message}（${error.body.code}）` : '加载失败';
  } finally {
    loading.value = false;
  }
}

onMounted(load);

async function onDecide(item: ApprovalItem, action: 'approve' | 'reject') {
  decidingId.value = item.id;
  notice.value = '';
  try {
    await decideApproval(item.id, action, comments.value[item.id]);
    items.value = items.value.filter((it) => it.id !== item.id);
    notice.value = `「${item.templateTitle ?? item.templateKey}」${action === 'approve' ? '已通过' : '已驳回'}`;
  } catch (error) {
    if (error instanceof ApiError && error.body.statusCode === 409) {
      // 别人（或另一个标签页）先处理了——以领域服务的裁决为准，刷新列表
      notice.value = '该申请已被处理，列表已刷新';
      await load();
    } else if (error instanceof ApiError) {
      pageError.value = `${error.body.message}（${error.body.code}）`;
    } else {
      pageError.value = '操作失败，请稍后再试';
    }
  } finally {
    decidingId.value = '';
  }
}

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
      <h1>待我审批</h1>
      <p class="muted">命中审批规则的申请会派到这里，通过或驳回后立即生效。</p>
    </header>

    <p v-if="degraded.length > 0" class="banner-degraded">
      部分信息暂不可用（{{ degraded.join('、') }}），对应列以「—」显示——列表主体不受影响
    </p>
    <p v-if="notice" class="notice">{{ notice }}</p>
    <p v-if="pageError" class="error">{{ pageError }}</p>

    <p v-if="loading" class="muted">加载中…</p>

    <div v-else-if="items.length === 0 && !pageError" class="page empty">
      <p class="empty-stamp stamp stamp-green">无待办</p>
      <p class="muted">没有待你审批的申请。有人提交大额申请时，会出现在这里。</p>
    </div>

    <div v-else-if="items.length > 0" class="page">
      <table class="data-table">
        <thead>
          <tr>
            <th>表单</th>
            <th>提交人</th>
            <th class="num">金额</th>
            <th>提交时间</th>
            <th>审批意见</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.id">
            <td>
              {{ item.templateTitle ?? item.templateKey }}
              <span class="stamp stamp-amber stamp-cell">{{
                STATUS_LABELS[item.status] ?? item.status
              }}</span>
            </td>
            <td>{{ item.submitterName ?? '—' }}</td>
            <td class="num">{{ formatAmount(item.amount) }}</td>
            <td class="mono time">{{ formatTime(item.submittedAt) }}</td>
            <td class="comment-cell">
              <input
                v-model="comments[item.id]"
                placeholder="意见（可选）"
                :disabled="decidingId === item.id"
              />
            </td>
            <td class="actions">
              <button
                class="btn-approve"
                :disabled="decidingId === item.id"
                @click="onDecide(item, 'approve')"
              >
                通过
              </button>
              <button
                class="btn-reject"
                :disabled="decidingId === item.id"
                @click="onDecide(item, 'reject')"
              >
                驳回
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.head {
  margin-bottom: 20px;
}

.notice {
  padding: 10px 14px;
  border: 1px solid var(--stamp-green);
  border-radius: var(--radius-sm);
  background: rgba(47, 107, 79, 0.06);
  color: var(--stamp-green);
  font-size: 14px;
  margin-bottom: 16px;
}

.empty {
  text-align: center;
  padding: 56px 28px;
}

.empty-stamp {
  font-size: 15px;
  margin-bottom: 16px;
}

.stamp-cell {
  margin-left: 10px;
}

.time {
  font-size: 13px;
  color: var(--ink-soft);
}

.comment-cell input {
  margin-top: 0;
  min-width: 140px;
  font-size: 13px;
}

.actions {
  white-space: nowrap;
}

.actions button {
  padding: 6px 14px;
  border-radius: var(--radius-sm);
  font-size: 13px;
}

.btn-approve {
  border: none;
  background: var(--stamp-green);
  color: #fff;
  margin-right: 8px;
}

.btn-approve:hover:not(:disabled) {
  background: #275a42;
}

.btn-reject {
  border: 1px solid var(--seal);
  background: transparent;
  color: var(--seal);
}

.btn-reject:hover:not(:disabled) {
  background: rgba(192, 58, 43, 0.07);
}
</style>
