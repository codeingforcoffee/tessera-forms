<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from './stores/auth';

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

// 登录页是全屏分栏布局，不套顶栏壳
const isLogin = computed(() => route.path === '/login');
const isFinance = computed(() => auth.user?.roles.includes('finance') ?? false);

function onLogout() {
  auth.logout();
  void router.push('/login');
}
</script>

<template>
  <router-view v-if="isLogin" />
  <div v-else class="shell">
    <header class="topbar">
      <div class="topbar-inner">
        <router-link to="/forms" class="brand">
          <span class="brand-mark" aria-hidden="true">
            <i></i><i></i><i></i><i class="seal"></i>
          </span>
          <span class="brand-name">Tessera</span>
        </router-link>
        <nav class="nav">
          <router-link to="/forms">表单中心</router-link>
          <router-link to="/my">我的申请</router-link>
          <!-- 导航按角色显隐只是 UX；员工直敲 /approvals 会被路由守卫和 BFF 403 双重拦下 -->
          <router-link v-if="isFinance" to="/approvals">待我审批</router-link>
        </nav>
        <span class="spacer"></span>
        <template v-if="auth.user">
          <span class="who">
            {{ auth.user.name }}
            <span class="role mono">{{ auth.user.roles.join('/') }}</span>
          </span>
          <button class="link-btn" @click="onLogout">退出</button>
        </template>
      </div>
    </header>
    <main class="main">
      <!-- :key 让 /forms/a → /forms/b 重挂载（FormFillPage 在 setup 期取一次 route.params） -->
      <router-view :key="route.path" />
    </main>
  </div>
</template>

<style scoped>
.shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.topbar {
  background: var(--tile);
  border-bottom: 1px solid var(--line);
}

.topbar-inner {
  max-width: var(--content-width);
  margin: 0 auto;
  padding: 0 24px;
  height: 60px;
  display: flex;
  align-items: center;
  gap: 28px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--ink);
}

/* 品牌记号：2×2 四粒嵌片，一粒印泥红 —— tessera 的本义 */
.brand-mark {
  display: grid;
  grid-template-columns: repeat(2, 9px);
  gap: 2px;
}

.brand-mark i {
  width: 9px;
  height: 9px;
  background: var(--ink);
  border-radius: 1.5px;
}

.brand-mark i.seal {
  background: var(--seal);
}

.brand-name {
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.nav {
  display: flex;
  gap: 22px;
}

.nav a {
  color: var(--ink-soft);
  padding: 18px 0 16px;
  border-bottom: 2px solid transparent;
}

.nav a:hover {
  color: var(--ink);
}

.nav a.router-link-active {
  color: var(--ink);
  font-weight: 600;
  border-bottom-color: var(--ink);
}

.spacer {
  flex: 1;
}

.who {
  color: var(--ink-soft);
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.role {
  font-size: 12px;
  color: var(--stone);
  border: 1px solid var(--line-strong);
  border-radius: 3px;
  padding: 0 6px;
}

.main {
  flex: 1;
  width: 100%;
  max-width: var(--content-width);
  margin: 0 auto;
  padding: 32px 24px 56px;
}

@media (max-width: 640px) {
  .topbar-inner {
    gap: 14px;
    padding: 0 16px;
  }

  .nav {
    gap: 14px;
  }

  .who .role {
    display: none;
  }

  .main {
    padding: 20px 16px 40px;
  }
}
</style>
