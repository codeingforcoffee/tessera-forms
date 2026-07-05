import { defineStore } from 'pinia';
import type { AuthUser, LoginResult } from '../types/schema';

const STORAGE_KEY = 'tessera.auth';

interface PersistedAuth {
  token: string | null;
  user: AuthUser | null;
}

function loadPersisted(): PersistedAuth {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedAuth;
    }
  } catch {
    // 存储损坏当作未登录
  }
  return { token: null, user: null };
}

/**
 * 认证状态：token + user，localStorage 持久化（刷新不掉登录态）。
 * 注意前端存的 token 只是"凭证的搬运工"——真正的校验永远在 BFF 验签，
 * 前端的登录态只影响 UI 呈现和路由守卫。
 */
export const useAuthStore = defineStore('auth', {
  state: (): PersistedAuth => loadPersisted(),
  actions: {
    setSession(result: LoginResult) {
      this.token = result.accessToken;
      this.user = result.user;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: this.token, user: this.user }));
    },
    logout() {
      this.token = null;
      this.user = null;
      localStorage.removeItem(STORAGE_KEY);
    },
  },
});
