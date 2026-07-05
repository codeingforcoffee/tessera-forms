import { createRouter, createWebHistory } from 'vue-router';
import ApprovalsPage from '../pages/ApprovalsPage.vue';
import FormCenterPage from '../pages/FormCenterPage.vue';
import FormFillPage from '../pages/FormFillPage.vue';
import LoginPage from '../pages/LoginPage.vue';
import MySubmissionsPage from '../pages/MySubmissionsPage.vue';
import { useAuthStore } from '../stores/auth';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/forms' },
    { path: '/login', component: LoginPage },
    // 静态段优先于动态段匹配，/forms 与 /forms/:key 不冲突
    { path: '/forms', component: FormCenterPage },
    { path: '/forms/:key', component: FormFillPage },
    { path: '/my', component: MySubmissionsPage },
    { path: '/approvals', component: ApprovalsPage, meta: { requiresRole: 'finance' } },
  ],
});

// 全局前置守卫：除 /login 外，没有 token 一律去登录。
// store 必须在守卫函数体内取（pinia 此时才初始化完成）。
router.beforeEach((to) => {
  const auth = useAuthStore();
  if (to.path !== '/login' && !auth.token) {
    return '/login';
  }
  // 角色守卫只是 UX（不给员工看一个必然 403 的页面）——真正的墙是 BFF 的 RolesGuard
  const requiredRole = to.meta.requiresRole as string | undefined;
  if (requiredRole && !auth.user?.roles.includes(requiredRole)) {
    return '/forms';
  }
});
