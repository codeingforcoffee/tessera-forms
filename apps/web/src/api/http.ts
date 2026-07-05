import { router } from '../router';
import { useAuthStore } from '../stores/auth';

/**
 * 前端与 BFF 之间的唯一通道 —— fetch 封装。
 *
 * 三件事（与 BFF 的 GlobalExceptionFilter 对称）：
 * 1. 自动注入 Authorization: Bearer <token>；
 * 2. 非 2xx 时解析 BFF 统一错误格式 { statusCode, code, message, details?, requestId }
 *    抛 ApiError——requestId 保留下来，报障时能和 BFF 日志对上（链路贯通的最后一环）；
 * 3. 401 统一兜底：清登录态、跳登录页（token 过期不需要每个页面自己处理）。
 */

export interface ApiErrorBody {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
  requestId?: string;
}

export class ApiError extends Error {
  constructor(public readonly body: ApiErrorBody) {
    super(body.message);
    this.name = 'ApiError';
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  // store/router 在函数体内取用（而非模块顶层执行），避开模块初始化顺序问题
  const auth = useAuthStore();

  const headers = new Headers(init?.headers);
  headers.set('accept', 'application/json');
  if (init?.body !== undefined) {
    headers.set('content-type', 'application/json');
  }
  if (auth.token) {
    headers.set('authorization', `Bearer ${auth.token}`);
  }

  const response = await fetch(path, { ...init, headers });

  const body: unknown = response.status === 204 ? undefined : await response.json().catch(() => undefined);

  if (!response.ok) {
    // 只有 401（身份失效）才清登录态踢回登录页；
    // 403 是"已登录但无权"（如员工访问审批接口），必须留在页面上呈现
    if (response.status === 401) {
      auth.logout();
      void router.push('/login');
    }
    const errorBody = (body as ApiErrorBody | undefined) ?? {
      statusCode: response.status,
      code: 'TESSERA_UNKNOWN',
      message: response.statusText || '请求失败',
    };
    throw new ApiError(errorBody);
  }
  return body as T;
}
