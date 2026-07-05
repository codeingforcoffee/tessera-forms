<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { login } from '../api/forms';
import { ApiError } from '../api/http';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const auth = useAuthStore();

const tenantSlug = ref('acme');
const email = ref('zhangsan@acme.test');
const password = ref('Tessera#Demo1');
const errorMessage = ref('');
const loading = ref(false);

// 品牌板上的嵌片纹样：固定 24 粒，少数几粒着色
const TILES = Array.from({ length: 24 }, (_, i) => i);
const ACCENT_TILES: Record<number, string> = { 5: 'seal', 10: 'lit', 14: 'lit', 19: 'lit' };

async function onSubmit() {
  loading.value = true;
  errorMessage.value = '';
  try {
    const result = await login(tenantSlug.value, email.value, password.value);
    auth.setSession(result);
    await router.push('/forms');
  } catch (error) {
    errorMessage.value =
      error instanceof ApiError
        ? `${error.body.message}（${error.body.code}）`
        : '网络异常，请稍后再试';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="login">
    <aside class="brand-panel">
      <div class="mosaic" aria-hidden="true">
        <i v-for="tile in TILES" :key="tile" :class="ACCENT_TILES[tile]"></i>
      </div>
      <h1 class="brand-title">Tessera</h1>
      <p class="brand-sub">表单填报台 · 前端 + BFF 学习项目</p>
      <p class="brand-note">
        张三（员工）与李四（财务）看到的是两个不同的系统：目录、字段、导航都由
        BFF 按角色裁剪。换 <span class="mono">lisi@acme.test</span> 登录试试（同一密码）。
      </p>
    </aside>

    <section class="form-panel">
      <form class="login-card" @submit.prevent="onSubmit">
        <h2>登录</h2>
        <p class="muted hint">演示账号已预填，直接登录即可。</p>
        <label>租户 <input v-model="tenantSlug" autocomplete="organization" /></label>
        <label>邮箱 <input v-model="email" autocomplete="username" /></label>
        <label>密码 <input v-model="password" type="password" autocomplete="current-password" /></label>
        <button type="submit" class="login-btn" :disabled="loading">
          {{ loading ? '登录中…' : '登录' }}
        </button>
        <p v-if="errorMessage" class="error">{{ errorMessage }}</p>
      </form>
    </section>
  </main>
</template>

<style scoped>
.login {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(320px, 5fr) 7fr;
}

.brand-panel {
  background: var(--ink);
  color: rgba(255, 255, 255, 0.92);
  padding: 64px 48px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.mosaic {
  display: grid;
  grid-template-columns: repeat(6, 14px);
  gap: 4px;
  margin-bottom: 36px;
}

.mosaic i {
  width: 14px;
  height: 14px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.12);
}

.mosaic i.lit {
  background: rgba(255, 255, 255, 0.38);
}

.mosaic i.seal {
  background: var(--seal);
}

.brand-title {
  font-size: 44px;
  color: #fff;
  margin-bottom: 4px;
}

.brand-sub {
  font-size: 15px;
  color: rgba(255, 255, 255, 0.65);
  margin: 0 0 28px;
}

.brand-note {
  font-size: 13px;
  line-height: 1.9;
  color: rgba(255, 255, 255, 0.55);
  max-width: 340px;
  margin: 0;
}

.form-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
}

.login-card {
  width: 100%;
  max-width: 360px;
}

.login-card h2 {
  font-size: 26px;
}

.hint {
  font-size: 13px;
  margin-top: 0;
}

.login-btn {
  width: 100%;
  margin-top: 18px;
}

.login-card .error {
  font-size: 13px;
  margin-top: 12px;
}

@media (max-width: 760px) {
  .login {
    grid-template-columns: 1fr;
  }

  .brand-panel {
    padding: 36px 24px;
  }

  .mosaic {
    margin-bottom: 20px;
  }

  .brand-title {
    font-size: 32px;
  }

  .brand-note {
    display: none;
  }
}
</style>
