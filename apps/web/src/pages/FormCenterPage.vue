<script setup lang="ts">
// 表单中心：目录数据来自 GET /api/forms——BFF 已按角色裁剪，
// 员工的目录里根本没有"预算调整"这块嵌片（不是前端 v-if 藏起来的）。
import { computed, onMounted, ref } from 'vue';
import { getCatalog } from '../api/forms';
import { ApiError } from '../api/http';
import type { CatalogItem } from '../types/schema';

const items = ref<CatalogItem[]>([]);
const loading = ref(true);
const pageError = ref('');
const activeCategory = ref('全部');

const CATEGORY_VARS: Record<string, string> = {
  信贷: 'var(--cat-credit)',
  财务: 'var(--cat-finance)',
  行政: 'var(--cat-admin)',
};

const categories = computed(() => ['全部', ...new Set(items.value.map((item) => item.category))]);

const visibleItems = computed(() =>
  activeCategory.value === '全部'
    ? items.value
    : items.value.filter((item) => item.category === activeCategory.value),
);

onMounted(async () => {
  try {
    items.value = (await getCatalog()).items;
  } catch (error) {
    pageError.value =
      error instanceof ApiError ? `${error.body.message}（${error.body.code}）` : '目录加载失败';
  } finally {
    loading.value = false;
  }
});

function catColor(category: string): string {
  return CATEGORY_VARS[category] ?? 'var(--cat-default)';
}
</script>

<template>
  <div>
    <header class="center-head">
      <h1>表单中心</h1>
      <p class="muted">
        选择业务开始填报
        <template v-if="!loading && !pageError">
          · <span class="mono">{{ items.length }}</span> 个可用业务
        </template>
      </p>
    </header>

    <p v-if="pageError" class="error">{{ pageError }}</p>
    <p v-else-if="loading" class="muted">加载中…</p>

    <template v-else>
      <div class="chips" role="tablist" aria-label="按类别筛选">
        <button
          v-for="category in categories"
          :key="category"
          class="chip"
          :class="{ active: category === activeCategory }"
          @click="activeCategory = category"
        >
          {{ category }}
        </button>
      </div>

      <div class="tiles">
        <router-link
          v-for="(item, index) in visibleItems"
          :key="item.key"
          class="tile-wrap"
          :style="{ '--cat': catColor(item.category), '--i': index }"
          :to="`/forms/${item.key}`"
        >
          <div class="tile">
            <span class="tile-cat" :style="{ color: catColor(item.category) }">
              {{ item.category }}
            </span>
            <h2 class="tile-title">{{ item.title }}</h2>
            <p class="tile-desc">{{ item.description }}</p>
            <p class="tile-meta mono">
              v{{ item.version }} · {{ item.fieldCount }} 个字段
              <span class="tile-go">去填报 →</span>
            </p>
          </div>
        </router-link>
      </div>

      <p v-if="visibleItems.length === 0" class="muted">该类别下暂无可填报的表单。</p>
    </template>
  </div>
</template>

<style scoped>
.center-head {
  margin-bottom: 20px;
}

.chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 22px;
}

.chip {
  border: 1px solid var(--line-strong);
  background: var(--tile);
  color: var(--ink-soft);
  border-radius: 999px;
  padding: 4px 16px;
  font-size: 13px;
}

.chip:hover {
  border-color: var(--ink);
  color: var(--ink);
}

.chip.active {
  background: var(--ink);
  border-color: var(--ink);
  color: #fff;
}

.tiles {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 18px;
}

/*
 * tessera 嵌片卡：白色卡片右上角被 clip-path 切掉一角，
 * 缺口处透出外层的品类色三角——像马赛克墙上一块可拾取的嵌片。
 * 阴影用 drop-shadow（跟随切角轮廓），box-shadow 会露出被切掉的直角。
 */
.tile-wrap {
  position: relative;
  display: block;
  color: inherit;
  filter: drop-shadow(0 1px 2px rgba(30, 44, 79, 0.06)) drop-shadow(0 4px 10px rgba(30, 44, 79, 0.07));
  transition:
    transform 0.18s ease,
    filter 0.18s ease;
  animation: tile-in 0.4s ease both;
  animation-delay: calc(var(--i) * 60ms);
}

.tile-wrap::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  border-style: solid;
  border-width: 0 26px 26px 0;
  border-color: transparent var(--cat) transparent transparent;
}

.tile-wrap:hover {
  transform: translateY(-3px);
  filter: drop-shadow(0 2px 4px rgba(30, 44, 79, 0.08)) drop-shadow(0 12px 22px rgba(30, 44, 79, 0.16));
}

.tile {
  background: var(--tile);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 20px 20px 16px;
  height: 100%;
  clip-path: polygon(0 0, calc(100% - 26px) 0, 100% 26px, 100% 100%, 0 100%);
  display: flex;
  flex-direction: column;
}

.tile-cat {
  font-size: 12px;
  letter-spacing: 0.2em;
  font-weight: 600;
}

.tile-title {
  font-size: 20px;
  margin: 8px 0 6px;
}

.tile-desc {
  color: var(--stone);
  font-size: 13px;
  line-height: 1.7;
  margin: 0 0 14px;
  flex: 1;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.tile-meta {
  font-size: 12px;
  color: var(--stone);
  margin: 0;
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.tile-go {
  color: var(--action);
  opacity: 0;
  transition: opacity 0.18s ease;
}

.tile-wrap:hover .tile-go {
  opacity: 1;
}

@keyframes tile-in {
  from {
    opacity: 0;
    transform: translateY(10px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
